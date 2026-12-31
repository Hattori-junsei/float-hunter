(() => {
  const SAVE_KEY = 'float_hunter_save_v1';

  // === STATE ===
  const defaultState = () => ({
    balance: 25.00,
    debt: 0,
    lifetimeValue: 0,
    casesOpened: 0,
    activeCaseId: 'alpha',
    multiCount: 1,
    turbo: false,
    muted: false,
    inventory: [],     // array of SkinInstance
    recentPulls: [],   // last 12 SkinInstance snapshots
    discovered: {},    // skinId -> { count, bestFloat, hasSpecial }
    upgrades: {
      multiOpen: 0,
      floatScanner: 0,
      broker: 0,
      stattrakMod: 0,
      goldAura: 0,
      snipeRadar: 0
    }
  });

  let state = loadState();
  let isSpinning = false;
  let currentTab = 'open';
  let invFilter = 'all';
  let invSort = 'value_desc';

  // Trade-Up transient state
  let tradeRarity = 'blue';
  let tradeSelectedIds = [];

  // Upgrader transient state
  let upgraderMult = 2;
  let upgraderSelectedId = null;
  let upgraderSpinning = false;
  let currentNeedleDeg = 0;

  // Market transient state
  let marketListings = [];
  let marketCountdown = 30;
  let currentTrend = GameData.TRENDS[0];
  let pendingRevealItems = [];

  let uidCounter = Date.now();
  function nextUid() {
    return 'i_' + (++uidCounter).toString(36);
  }

  // === PERSISTENCE ===
  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      return {
        ...base,
        ...parsed,
        upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) }
      };
    } catch (_) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  // === FORMATTING ===
  function fmtMoney(n) {
    if (n >= 10000) return '$' + n.toLocaleString('en-US', { maximumFractionDigits: 0 });
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtFloat(f) {
    return f.toFixed(4);
  }

  // === RANK & BONUSES ===
  function getRank() {
    let r = GameData.RANKS[0];
    for (const rank of GameData.RANKS) {
      if (state.lifetimeValue >= rank.threshold) r = rank;
    }
    return r;
  }

  function getNextRank() {
    const cur = getRank();
    return GameData.RANKS.find(r => r.level === cur.level + 1) || null;
  }

  function getSellMultiplier(skinDef) {
    const brokerBonus = 1 + (state.upgrades.broker || 0) * 0.05;
    const rank = getRank();
    const rankBonus = rank.level >= 6 ? 1.20 : rank.level >= 5 ? 1.10 : 1.0;
    const trendBonus = (currentTrend.cat && skinDef.cat === currentTrend.cat) ? currentTrend.mult : 1.0;
    return brokerBonus * rankBonus * trendBonus;
  }

  // === ITEM GENERATION & PRICING ===
  function rollFloat(skinDef, biasBoost = 0) {
    // Weighted slightly toward mid floats, with Float Scanner gently pulling lower
    let raw = Math.random();
    if (biasBoost > 0 && Math.random() < biasBoost) {
      raw = Math.pow(raw, 1.85);
    }
    // Occasional ultra-low or ultra-high collector roll
    const r = Math.random();
    if (r < 0.025 + biasBoost * 0.08) {
      raw = Math.random() * 0.015;
    } else if (r > 0.985) {
      raw = 0.97 + Math.random() * 0.03;
    }
    const f = skinDef.minFloat + raw * (skinDef.maxFloat - skinDef.minFloat);
    return Math.min(0.9999, Math.max(0.0001, f));
  }

  function computeBaseValue(skinDef, floatVal, stattrak, pattern) {
    const wear = GameData.getWearInfo(floatVal);
    let val = skinDef.basePrice * wear.mult;

    // Ultra-low float bonus (0.00x)
    if (floatVal < 0.005) {
      val *= 2.4;
    } else if (floatVal < 0.015) {
      val *= 1.45;
    } else if (floatVal > 0.98) {
      // Max Battle-Scarred collector meme bonus
      val *= 1.85;
    }

    if (stattrak) val *= 1.95;
    if (pattern && pattern.mult) val *= pattern.mult;

    return Math.max(0.05, Number(val.toFixed(2)));
  }

  function getLiveSellPrice(item) {
    const def = GameData.getSkin(item.skinId);
    if (!def) return item.baseValue;
    return Number((item.baseValue * getSellMultiplier(def)).toFixed(2));
  }

  function getSpecialTag(item) {
    if (item.pattern && item.pattern.css) {
      return { label: item.pattern.label, css: item.pattern.css, isSpecial: true };
    }
    if (item.float < 0.005) {
      return { label: '0.00x 極美品', css: 'lowfloat', isSpecial: true };
    }
    if (item.float > 0.98) {
      return { label: 'MAX BS', css: 'blackpearl', isSpecial: true };
    }
    return null;
  }

  function createSkinInstance(skinDef, options = {}) {
    const floatBias = (state.upgrades.floatScanner || 0) * 0.06;
    const floatVal = options.float !== undefined ? options.float : rollFloat(skinDef, floatBias);
    const stChance = 0.10 + (state.upgrades.stattrakMod || 0) * 0.03;
    const stattrak = options.stattrak !== undefined ? options.stattrak : (Math.random() < stChance);
    const pattern = options.pattern !== undefined ? options.pattern : GameData.rollPattern(skinDef);
    const baseValue = computeBaseValue(skinDef, floatVal, stattrak, pattern);

    return {
      uid: nextUid(),
      skinId: skinDef.id,
      float: floatVal,
      wear: GameData.getWearInfo(floatVal).code,
      stattrak,
      pattern,
      baseValue,
      locked: false,
      createdAt: Date.now()
    };
  }

  function recordDiscovery(item) {
    const cur = state.discovered[item.skinId];
    const spec = !!getSpecialTag(item);
    if (!cur) {
      state.discovered[item.skinId] = { count: 1, bestFloat: item.float, hasSpecial: spec };
    } else {
      cur.count += 1;
      if (item.float < cur.bestFloat) cur.bestFloat = item.float;
      if (spec) cur.hasSpecial = true;
    }
  }

  function addItemToInventory(item, countLifetime = true) {
    state.inventory.unshift(item);
    recordDiscovery(item);
    if (countLifetime) {
      const oldRank = getRank().level;
      state.lifetimeValue += item.baseValue;
      const newRank = getRank();
      if (newRank.level > oldRank) {
        toast(`🎉 ランク昇格！ ${newRank.name} (${newRank.perk})`, 'gold');
        SoundFX.reveal('gold', true);
      }
    }
  }

  function sellItemByUid(uid, silent = false) {
    const idx = state.inventory.findIndex(i => i.uid === uid);
    if (idx === -1) return 0;
    const item = state.inventory[idx];
    if (item.locked) return 0;
    const gross = getLiveSellPrice(item);
    state.inventory.splice(idx, 1);

    // Auto-garnish 15% if in debt
    let net = gross;
    if (state.debt > 0) {
      const garnish = Math.min(state.debt, Number((gross * 0.15).toFixed(2)));
      state.debt = Math.max(0, Number((state.debt - garnish).toFixed(2)));
      net = Number((gross - garnish).toFixed(2));
    }
    state.balance = Number((state.balance + net).toFixed(2));

    // Clean trade/upgrader selection references
    tradeSelectedIds = tradeSelectedIds.filter(id => id !== uid);
    if (upgraderSelectedId === uid) upgraderSelectedId = null;

    if (!silent) {
      SoundFX.cash();
      toast(`売却 +${fmtMoney(net)}`, 'good');
      saveState();
      renderAll();
    }
    return net;
  }

  // === ROLL FROM CASE ===
  function rollRarityForCase() {
    const auraBoost = 1 + (state.upgrades.goldAura || 0) * 0.25;
    const weights = {
      blue: GameData.RARITIES.blue.weight,
      purple: GameData.RARITIES.purple.weight,
      pink: GameData.RARITIES.pink.weight,
      red: GameData.RARITIES.red.weight * auraBoost,
      gold: GameData.RARITIES.gold.weight * auraBoost
    };
    const total = Object.values(weights).reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (const key of ['gold', 'red', 'pink', 'purple', 'blue']) {
      r -= weights[key];
      if (r <= 0) return key;
    }
    return 'blue';
  }

  function rollSkinFromCase(caseId, forcedRarity = null) {
    const rarity = forcedRarity || rollRarityForCase();
    const pool = GameData.SKINS.filter(s => s.caseId === caseId && s.rarity === rarity);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || GameData.SKINS.find(s => s.caseId === caseId);
    return createSkinInstance(chosen);
  }

  // === FX & TOASTS ===
  function flashScreen(color) {
    const el = document.getElementById('screen-flash');
    el.style.background = color;
    el.style.opacity = '0.55';
    requestAnimationFrame(() => {
      setTimeout(() => { el.style.opacity = '0'; }, 60);
    });
  }

  function toast(msg, type = '') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, 2400);
  }

  // === ROULETTE ENGINE (with CS:GO Near-Miss Tension!) ===
  function buildReelHTML(skinDef, instance = null) {
    const isGold = skinDef.rarity === 'gold';
    const inner = isGold
      ? `<div class="gold-star">★</div><div class="reel-item-name">★ RARE SPECIAL ★</div>`
      : `<div class="reel-item-svg">${WeaponSVG.render(skinDef, instance)}</div>
         <div class="reel-item-name">${skinDef.name}</div>`;
    return `<div class="reel-item r-${skinDef.rarity}">${inner}</div>`;
  }

  function populateIdleReels() {
    const wrapper = document.getElementById('reels-wrapper');
    const count = state.multiCount;
    wrapper.className = `reels-wrapper multi-${count}`;
    wrapper.innerHTML = '';

    const caseSkins = GameData.SKINS.filter(s => s.caseId === state.activeCaseId);
    for (let i = 0; i < count; i++) {
      const cont = document.createElement('div');
      cont.className = 'reel-container';
      cont.innerHTML = `
        <div class="reel-pointer-top"></div>
        <div class="reel-pointer-bottom"></div>
        <div class="reel-center-line"></div>
        <div class="reel-track" id="reel-track-${i}"></div>
      `;
      wrapper.appendChild(cont);

      const track = cont.querySelector('.reel-track');
      let html = '';
      for (let k = 0; k < 14; k++) {
        const s = caseSkins[k % caseSkins.length];
        html += buildReelHTML(s);
      }
      track.innerHTML = html;
      track.style.transform = 'translateX(-120px)';
    }
  }

  async function openCaseAction() {
    if (isSpinning) return;
    const caseDef = GameData.getCase(state.activeCaseId);
    const rank = getRank();
    if (rank.level < caseDef.minRank) {
      toast(`ランク不足！ ${GameData.RANKS[caseDef.minRank].name} で解放されます`, 'bad');
      return;
    }

    const totalCost = Number((caseDef.price * state.multiCount).toFixed(2));
    if (state.balance < totalCost) {
      toast('残高不足です！倉庫のスキンを売るか融資を受けてください', 'bad');
      return;
    }

    isSpinning = true;
    state.balance = Number((state.balance - totalCost).toFixed(2));
    state.casesOpened += state.multiCount;
    saveState();
    renderHeader();
    updateOpenButtonState();

    SoundFX.keyUnlock();

    const winners = [];
    const count = state.multiCount;
    const TOTAL_SLOTS = 56;
    const WIN_INDEX = 45;
    const SLOT_W = 102; // 96px item + 6px gap

    const wrapper = document.getElementById('reels-wrapper');
    wrapper.className = `reels-wrapper multi-${count}`;
    wrapper.innerHTML = '';

    const tracks = [];
    const targetOffsets = [];

    for (let r = 0; r < count; r++) {
      const winner = rollSkinFromCase(caseDef.id);
      winners.push(winner);
      const winDef = GameData.getSkin(winner.skinId);

      const cont = document.createElement('div');
      cont.className = 'reel-container';
      cont.innerHTML = `
        <div class="reel-pointer-top"></div>
        <div class="reel-pointer-bottom"></div>
        <div class="reel-center-line"></div>
        <div class="reel-track" id="reel-track-${r}"></div>
      `;
      wrapper.appendChild(cont);
      const track = cont.querySelector('.reel-track');

      // Build reel items with occasional juicy near-misses right next to WIN_INDEX!
      const nearMiss = (winDef.rarity === 'blue' || winDef.rarity === 'purple') && Math.random() < 0.42;
      const nearSide = Math.random() < 0.5 ? WIN_INDEX - 1 : WIN_INDEX + 1;
      const nearRarity = Math.random() < 0.45 ? 'gold' : 'red';

      let html = '';
      for (let i = 0; i < TOTAL_SLOTS; i++) {
        if (i === WIN_INDEX) {
          html += buildReelHTML(winDef, winner);
        } else if (nearMiss && i === nearSide) {
          const teasePool = GameData.SKINS.filter(s => s.caseId === caseDef.id && s.rarity === nearRarity);
          const teaseDef = teasePool[Math.floor(Math.random() * teasePool.length)] || winDef;
          html += buildReelHTML(teaseDef);
        } else {
          // Visual reel distribution (slightly more colorful than pure blue)
          const vr = Math.random();
          const visRarity = vr < 0.025 ? 'gold' : vr < 0.07 ? 'red' : vr < 0.17 ? 'pink' : vr < 0.42 ? 'purple' : 'blue';
          const pool = GameData.SKINS.filter(s => s.caseId === caseDef.id && s.rarity === visRarity);
          const sDef = pool[Math.floor(Math.random() * pool.length)] || winDef;
          html += buildReelHTML(sDef);
        }
      }
      track.innerHTML = html;

      const contWidth = cont.clientWidth || 340;
      // Random landing jitter within the winning tile (-34px to +34px) for authentic edge-of-seat stops!
      const jitter = (Math.random() - 0.5) * 68;
      const targetX = WIN_INDEX * SLOT_W + 48 - contWidth / 2 + jitter;
      tracks.push(track);
      targetOffsets.push(targetX);
    }

    // Animate with smooth quintic ease-out and synchronized Web Audio ticks
    const duration = state.turbo ? 1350 : 4100;
    const startTime = performance.now();
    let lastTickSlot = -1;

    await new Promise(resolve => {
      function frame(now) {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        // Quintic ease-out: fast start, agonizingly slow suspenseful finish
        const ease = 1 - Math.pow(1 - t, 4.4);

        tracks.forEach((tr, idx) => {
          const x = targetOffsets[idx] * ease;
          tr.style.transform = `translate3d(${-x}px, 0, 0)`;
        });

        // Tick audio synced to primary reel passing slots
        const curSlot = Math.floor((targetOffsets[0] * ease) / SLOT_W);
        if (curSlot !== lastTickSlot) {
          lastTickSlot = curSlot;
          const speedRatio = Math.pow(1 - t, 2);
          SoundFX.tick(speedRatio);
        }

        if (t < 1) {
          requestAnimationFrame(frame);
        } else {
          resolve();
        }
      }
      requestAnimationFrame(frame);
    });

    // Determine highest rarity pulled for FX
    let bestRarity = 'blue';
    let anySpecial = false;
    winners.forEach(w => {
      const d = GameData.getSkin(w.skinId);
      if (GameData.RARITIES[d.rarity].order > GameData.RARITIES[bestRarity].order) {
        bestRarity = d.rarity;
      }
      if (getSpecialTag(w)) anySpecial = true;

      addItemToInventory(w, true);
      state.recentPulls.unshift(w);
      if (state.recentPulls.length > 14) state.recentPulls.pop();
    });

    saveState();

    // Flash & Sound
    if (bestRarity === 'gold') flashScreen('rgba(255, 215, 0, 0.85)');
    else if (bestRarity === 'red') flashScreen('rgba(235, 75, 75, 0.75)');
    else if (bestRarity === 'pink') flashScreen('rgba(211, 44, 230, 0.55)');
    else if (anySpecial) flashScreen('rgba(56, 189, 248, 0.65)');

    SoundFX.reveal(bestRarity, anySpecial);
    showRevealModal(winners, 'UNBOXED!');

    isSpinning = false;
    renderAll();
  }

  function showRevealModal(items, titleText) {
    pendingRevealItems = items;
    const modal = document.getElementById('reveal-modal');
    const header = document.getElementById('reveal-header');
    const list = document.getElementById('reveal-items');
    header.textContent = titleText;

    let totalSell = 0;
    list.innerHTML = items.map(item => {
      const def = GameData.getSkin(item.skinId);
      const sellVal = getLiveSellPrice(item);
      totalSell += sellVal;
      const spec = getSpecialTag(item);
      const wearInfo = GameData.getWearInfo(item.float);
      const pct = Math.min(100, Math.max(0, item.float * 100));

      return `
        <div class="reveal-item-box r-${def.rarity}">
          ${spec ? `<div class="pattern-pill ${spec.css}" style="display:inline-block;padding:3px 9px;font-size:10px;margin-bottom:4px;">★ ${spec.label}</div>` : ''}
          <div class="reveal-svg">${WeaponSVG.render(def, item)}</div>
          <div class="reveal-name">
            ${item.stattrak ? `<span class="st-tag">StatTrak™ </span>` : ''}${def.weapon} | ${def.name}
          </div>
          <div class="reveal-sub">${wearInfo.name} (${wearInfo.code}) • Float ${fmtFloat(item.float)}</div>
          <div class="float-bar-wrap">
            <div class="float-bar"><div class="float-marker" style="left:${pct}%"></div></div>
          </div>
          <div class="reveal-price">${fmtMoney(sellVal)}</div>
        </div>
      `;
    }).join('');

    document.getElementById('reveal-sell-val').textContent = fmtMoney(totalSell);
    modal.classList.remove('hidden');
  }

  // === TRADE-UP CONTRACT (Real CS:GO Math!) ===
  function getTradeEligibleItems() {
    return state.inventory.filter(item => {
      if (item.locked) return false;
      const def = GameData.getSkin(item.skinId);
      return def && def.rarity === tradeRarity;
    });
  }

  function calculateTradeOutcomes() {
    const selected = tradeSelectedIds
      .map(id => state.inventory.find(i => i.uid === id))
      .filter(Boolean);

    if (selected.length === 0) return { avgFloat: 0, outcomes: [] };

    const avgFloat = selected.reduce((s, i) => s + i.float, 0) / selected.length;
    const nextRarity = GameData.RARITIES[tradeRarity].next;
    const caseCounts = {};
    selected.forEach(item => {
      const def = GameData.getSkin(item.skinId);
      caseCounts[def.caseId] = (caseCounts[def.caseId] || 0) + 1;
    });

    const outcomes = [];
    for (const [caseId, cnt] of Object.entries(caseCounts)) {
      const targets = GameData.SKINS.filter(s => s.caseId === caseId && s.rarity === nextRarity);
      const caseProb = cnt / selected.length;
      targets.forEach(t => {
        const predFloat = Math.min(0.9999, Math.max(0.0001, t.minFloat + avgFloat * (t.maxFloat - t.minFloat)));
        const predWear = GameData.getWearInfo(predFloat).code;
        outcomes.push({
          skinDef: t,
          prob: caseProb / targets.length,
          predFloat,
          predWear
        });
      });
    }
    outcomes.sort((a, b) => b.prob - a.prob);
    return { avgFloat, outcomes };
  }

  function executeTradeUp() {
    if (tradeSelectedIds.length !== 10) return;
    const { avgFloat, outcomes } = calculateTradeOutcomes();
    if (outcomes.length === 0) return;

    // StatTrak chance scales with how many StatTrak inputs were used
    const selectedItems = tradeSelectedIds.map(id => state.inventory.find(i => i.uid === id)).filter(Boolean);
    const stRatio = selectedItems.filter(i => i.stattrak).length / 10;

    // Roll outcome based on exact probability
    let r = Math.random();
    let chosen = outcomes[outcomes.length - 1];
    for (const o of outcomes) {
      r -= o.prob;
      if (r <= 0) { chosen = o; break; }
    }

    // Remove the 10 consumed skins
    const idSet = new Set(tradeSelectedIds);
    state.inventory = state.inventory.filter(i => !idSet.has(i.uid));
    tradeSelectedIds = [];

    const result = createSkinInstance(chosen.skinDef, {
      float: chosen.predFloat,
      stattrak: Math.random() < stRatio
    });

    addItemToInventory(result, true);
    saveState();

    const rarity = chosen.skinDef.rarity;
    if (rarity === 'red') flashScreen('rgba(235, 75, 75, 0.78)');
    else if (rarity === 'pink') flashScreen('rgba(211, 44, 230, 0.55)');
    SoundFX.reveal(rarity, !!getSpecialTag(result));
    showRevealModal([result], 'TRADE-UP CONTRACT COMPLETE!');
    renderAll();
  }

  // === UPGRADER (Circular Risk Wheel) ===
  function getUpgraderChance(mult) {
    // 92% RTP-style fair-ish thrilling odds
    return Math.min(80, Number((92 / mult).toFixed(1)));
  }

  function updateUpgraderWheel() {
    const chance = getUpgraderChance(upgraderMult);
    const circum = 2 * Math.PI * 86; // ~540.35
    const arcLen = circum * (chance / 100);
    document.getElementById('upgrader-arc').setAttribute('stroke-dasharray', `${arcLen.toFixed(1)} ${circum.toFixed(1)}`);
    document.getElementById('upgrader-chance').textContent = `${chance.toFixed(1)}%`;
    document.getElementById('upgrader-mult-label').textContent = `${upgraderMult}x`;
  }

  async function spinUpgrader() {
    if (upgraderSpinning || !upgraderSelectedId) return;
    const item = state.inventory.find(i => i.uid === upgraderSelectedId);
    if (!item || item.locked) return;

    upgraderSpinning = true;
    document.getElementById('btn-upgrade-spin').disabled = true;
    SoundFX.keyUnlock();

    const chance = getUpgraderChance(upgraderMult);
    const winAngleMax = (chance / 100) * 360;
    const rollDeg = Math.random() * 360;
    const isWin = rollDeg <= winAngleMax;

    // Spin 5 full rotations + land on rollDeg
    const startDeg = currentNeedleDeg % 360;
    const totalDelta = 360 * 5 + ((rollDeg - startDeg + 360) % 360);
    const duration = 2700;
    const startTime = performance.now();
    const needle = document.getElementById('upgrader-needle');
    let lastTick = -1;

    await new Promise(resolve => {
      function frame(now) {
        const t = Math.min(1, (now - startTime) / duration);
        const ease = 1 - Math.pow(1 - t, 3.8);
        const deg = startDeg + totalDelta * ease;
        needle.setAttribute('transform', `rotate(${deg.toFixed(2)} 100 100)`);

        const tickBucket = Math.floor(deg / 24);
        if (tickBucket !== lastTick) {
          lastTick = tickBucket;
          SoundFX.tick(1 - t);
        }

        if (t < 1) requestAnimationFrame(frame);
        else {
          currentNeedleDeg = rollDeg;
          resolve();
        }
      }
      requestAnimationFrame(frame);
    });

    // Remove wagered item
    const targetValue = getLiveSellPrice(item) * upgraderMult;
    state.inventory = state.inventory.filter(i => i.uid !== item.uid);
    upgraderSelectedId = null;

    if (isWin) {
      // Pick a skin closest to targetValue (preferring higher rarity!)
      let bestDef = GameData.SKINS[0];
      let bestDiff = Infinity;
      for (const s of GameData.SKINS) {
        const diff = Math.abs(s.basePrice * 1.4 - targetValue);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestDef = s;
        }
      }
      const reward = createSkinInstance(bestDef);
      // Ensure reward feels worth the win multiplier
      if (reward.baseValue < targetValue * 0.78) {
        reward.baseValue = Number((targetValue * (0.92 + Math.random() * 0.25)).toFixed(2));
      }
      addItemToInventory(reward, true);
      SoundFX.upgradeWin();
      flashScreen('rgba(34, 197, 94, 0.55)');
      showRevealModal([reward], `UPGRADE SUCCESS! (${upgraderMult}x)`);
    } else {
      SoundFX.fail();
      flashScreen('rgba(239, 68, 68, 0.45)');
      toast('アップグレード失敗… スキンは消滅しました', 'bad');
    }

    saveState();
    upgraderSpinning = false;
    renderAll();
  }

  // === LIVE MARKET (SNIPE & TRENDS) ===
  function refreshMarket() {
    const rank = getRank();
    const unlockedCases = GameData.CASES.filter(c => c.minRank <= rank.level).map(c => c.id);
    const pool = GameData.SKINS.filter(s => unlockedCases.includes(s.caseId));
    const slotCount = 5 + (state.upgrades.snipeRadar || 0);
    const snipeChance = 0.24 + (state.upgrades.snipeRadar || 0) * 0.08;

    // Roll new Trend every refresh (45% chance to change)
    if (Math.random() < 0.45) {
      currentTrend = GameData.TRENDS[Math.floor(Math.random() * GameData.TRENDS.length)];
    }

    marketListings = [];
    let hasSnipe = false;

    for (let i = 0; i < slotCount; i++) {
      const def = pool[Math.floor(Math.random() * pool.length)];
      const isSnipe = Math.random() < snipeChance;
      let instance;
      let askPrice;

      if (isSnipe) {
        hasSnipe = true;
        // Clueless NPC lists an ultra-low float, StatTrak, or Mythic Pattern at normal price!
        const snipeType = Math.random();
        if (def.canPattern && snipeType < 0.55) {
          let forcedPat = null;
          if (def.canPattern === 'case_hardened') forcedPat = { type: 'bluegem', label: 'BLUE GEM #661', mult: 7.5, css: 'bluegem', tier: 'mythic', seed: 661 };
          else if (def.canPattern === 'fade') forcedPat = { type: 'fullfade', label: 'FULL FADE 100%', mult: 2.8, css: 'fullfade', tier: 'rare', seed: 100 };
          else if (def.canPattern === 'doppler') forcedPat = { type: 'sapphire', label: 'SAPPHIRE', mult: 4.8, css: 'sapphire', tier: 'mythic', seed: 416 };
          instance = createSkinInstance(def, { pattern: forcedPat });
        } else {
          const lowF = def.minFloat + Math.random() * Math.min(0.004, (def.maxFloat - def.minFloat) * 0.05);
          instance = createSkinInstance(def, { float: lowF, stattrak: Math.random() < 0.4 });
        }
        // Priced as if it were a normal plain skin (huge profit margin!)
        askPrice = Number((def.basePrice * (0.95 + Math.random() * 0.35)).toFixed(2));
        if (askPrice >= instance.baseValue * 0.72) {
          askPrice = Number((instance.baseValue * 0.52).toFixed(2));
        }
      } else {
        instance = createSkinInstance(def);
        askPrice = Number((instance.baseValue * (1.02 + Math.random() * 0.16)).toFixed(2));
      }

      marketListings.push({
        id: nextUid(),
        instance,
        askPrice,
        isSnipe,
        sold: false
      });
    }

    marketCountdown = 30;
    const dot = document.getElementById('market-dot');
    if (hasSnipe && currentTab !== 'market') {
      dot.classList.remove('hidden');
    }
    renderMarket();
    renderTicker();
  }

  function buyMarketListing(listingId) {
    const entry = marketListings.find(m => m.id === listingId);
    if (!entry || entry.sold) return;
    if (state.balance < entry.askPrice) {
      toast('残高不足です！', 'bad');
      return;
    }

    state.balance = Number((state.balance - entry.askPrice).toFixed(2));
    entry.sold = true;
    addItemToInventory(entry.instance, true);
    saveState();

    const realVal = getLiveSellPrice(entry.instance);
    if (realVal > entry.askPrice * 1.25) {
      SoundFX.snipe();
      flashScreen('rgba(34, 197, 94, 0.45)');
      toast(`🎯 スナイプ成功！ 買値 ${fmtMoney(entry.askPrice)} → 査定 ${fmtMoney(realVal)}`, 'gold');
    } else {
      SoundFX.cash();
      toast(`購入完了！倉庫に追加されました`, 'good');
    }
    renderAll();
  }

  // === RENDERERS ===
  function renderHeader() {
    const rank = getRank();
    document.getElementById('rank-icon').textContent = rank.icon;
    document.getElementById('rank-name').textContent = rank.name;
    document.getElementById('balance-display').textContent = fmtMoney(state.balance);

    const debtBadge = document.getElementById('debt-badge');
    if (state.debt > 0) {
      debtBadge.textContent = `借金 ${fmtMoney(state.debt)}`;
      debtBadge.classList.remove('hidden');
    } else {
      debtBadge.classList.add('hidden');
    }

    const discCount = Object.keys(state.discovered).length;
    document.getElementById('collection-count').textContent = `${discCount}/${GameData.SKINS.length}`;
    document.getElementById('btn-sound').textContent = state.muted ? '🔇' : '🔊';
  }

  function renderTicker() {
    document.getElementById('ticker-text').textContent = currentTrend.text;
    document.getElementById('trend-body').textContent = currentTrend.text;
  }

  function renderCaseSelector() {
    const container = document.getElementById('case-selector');
    const rank = getRank();

    container.innerHTML = GameData.CASES.map(c => {
      const locked = rank.level < c.minRank;
      const active = c.id === state.activeCaseId;
      return `
        <button class="case-tab ${active ? 'active' : ''} ${locked ? 'locked' : ''}" data-case="${c.id}">
          <div class="case-tab-icon">${c.icon}</div>
          <div class="case-tab-name">${c.short}</div>
          ${locked
            ? `<div class="case-tab-lock">🔒 ${GameData.RANKS[c.minRank].name.split(' ')[0]}</div>`
            : `<div class="case-tab-price">${fmtMoney(c.price)}</div>`
          }
        </button>
      `;
    }).join('');

    const activeCase = GameData.getCase(state.activeCaseId);
    document.getElementById('active-case-name').textContent = activeCase.name;
    document.getElementById('active-case-desc').textContent = activeCase.desc;

    // Multi-open buttons
    const maxMulti = 1 + (state.upgrades.multiOpen || 0);
    if (state.multiCount > maxMulti) state.multiCount = maxMulti;
    document.querySelectorAll('#multi-toggle .seg-btn').forEach(btn => {
      const n = Number(btn.dataset.count);
      const isLocked = n > maxMulti;
      btn.classList.toggle('locked', isLocked);
      btn.classList.toggle('active', n === state.multiCount);
      btn.textContent = isLocked ? `${n}連 🔒` : `${n}連`;
    });

    updateOpenButtonState();
    renderRecentPulls();
  }

  function updateOpenButtonState() {
    const caseDef = GameData.getCase(state.activeCaseId);
    const totalCost = caseDef.price * state.multiCount;
    const btn = document.getElementById('btn-open-case');
    document.getElementById('open-price').textContent = fmtMoney(totalCost);
    btn.disabled = isSpinning || state.balance < totalCost;

    // Show bailout if player cannot afford cheapest case and has low inventory value
    const invVal = state.inventory.reduce((s, i) => s + (i.locked ? 0 : getLiveSellPrice(i)), 0);
    const bailout = document.getElementById('bailout-card');
    if (state.balance < 2.50 && invVal < 2.50 && !isSpinning) {
      bailout.classList.remove('hidden');
    } else {
      bailout.classList.add('hidden');
    }
  }

  function renderRecentPulls() {
    const el = document.getElementById('recent-strip');
    if (state.recentPulls.length === 0) {
      el.innerHTML = `<div class="empty-hint">ケースを開封するとここに履歴が表示されます</div>`;
      return;
    }
    el.innerHTML = state.recentPulls.map(item => {
      const def = GameData.getSkin(item.skinId);
      const val = getLiveSellPrice(item);
      return `
        <div class="recent-chip r-${def.rarity}" data-inspect="${item.uid}">
          <div style="height:30px">${WeaponSVG.render(def, item)}</div>
          <div class="recent-chip-name">${def.name}</div>
          <div class="recent-chip-val">${fmtMoney(val)}</div>
        </div>
      `;
    }).join('');
  }

  function renderSkinCardHTML(item, extraClass = '') {
    const def = GameData.getSkin(item.skinId);
    const val = getLiveSellPrice(item);
    const spec = getSpecialTag(item);
    return `
      <div class="skin-card r-${def.rarity} ${extraClass}" data-uid="${item.uid}">
        <div class="skin-card-top">
          <span class="wear-tag">${item.wear}</span>
          <span>
            ${item.stattrak ? `<span class="st-tag">ST</span>` : ''}
            ${item.locked ? `<span class="lock-tag">🔒</span>` : ''}
          </span>
        </div>
        <div class="skin-svg-box">${WeaponSVG.render(def, item)}</div>
        ${spec ? `<div class="pattern-pill ${spec.css}">${spec.label}</div>` : ''}
        <div class="skin-card-weapon">${def.weapon}</div>
        <div class="skin-card-name">${def.name}</div>
        <div class="skin-card-foot">
          <span class="skin-card-float">${item.float.toFixed(3)}</span>
          <span class="skin-card-price">${fmtMoney(val)}</span>
        </div>
      </div>
    `;
  }

  function renderInventory() {
    document.getElementById('inv-count').textContent = state.inventory.length;
    const totalVal = state.inventory.reduce((s, i) => s + getLiveSellPrice(i), 0);
    document.getElementById('inv-total-value').textContent = fmtMoney(totalVal);

    let list = [...state.inventory];
    if (invFilter === 'special') {
      list = list.filter(i => !!getSpecialTag(i) || i.stattrak);
    } else if (invFilter !== 'all') {
      list = list.filter(i => GameData.getSkin(i.skinId).rarity === invFilter);
    }

    if (invSort === 'value_desc') list.sort((a, b) => getLiveSellPrice(b) - getLiveSellPrice(a));
    else if (invSort === 'newest') list.sort((a, b) => b.createdAt - a.createdAt);
    else if (invSort === 'float_asc') list.sort((a, b) => a.float - b.float);
    else if (invSort === 'rarity_desc') {
      list.sort((a, b) => GameData.RARITIES[GameData.getSkin(b.skinId).rarity].order - GameData.RARITIES[GameData.getSkin(a.skinId).rarity].order);
    }

    const grid = document.getElementById('inv-grid');
    if (list.length === 0) {
      grid.innerHTML = `<div class="empty-hint">該当するスキンがありません</div>`;
      return;
    }
    grid.innerHTML = list.map(i => renderSkinCardHTML(i)).join('');
  }

  function renderTradeUp() {
    // Prune invalid selected IDs
    tradeSelectedIds = tradeSelectedIds.filter(id => {
      const it = state.inventory.find(i => i.uid === id);
      return it && !it.locked && GameData.getSkin(it.skinId).rarity === tradeRarity;
    });

    // 10 slots
    const slotsEl = document.getElementById('trade-slots');
    let slotsHTML = '';
    for (let i = 0; i < 10; i++) {
      const uid = tradeSelectedIds[i];
      if (uid) {
        const item = state.inventory.find(x => x.uid === uid);
        const def = GameData.getSkin(item.skinId);
        slotsHTML += `
          <div class="trade-slot filled" data-remove-uid="${uid}">
            <div style="width:100%;height:32px">${WeaponSVG.render(def, item)}</div>
            <div style="font-size:8px;color:#cbd5e1">${item.float.toFixed(3)}</div>
          </div>`;
      } else {
        slotsHTML += `<div class="trade-slot">${i + 1}</div>`;
      }
    }
    slotsEl.innerHTML = slotsHTML;

    // Preview
    const { avgFloat, outcomes } = calculateTradeOutcomes();
    document.getElementById('trade-count').textContent = `${tradeSelectedIds.length} / 10`;
    document.getElementById('trade-avg-float').textContent = tradeSelectedIds.length > 0 ? fmtFloat(avgFloat) : '-';

    const outEl = document.getElementById('trade-outcomes');
    if (outcomes.length === 0) {
      outEl.innerHTML = `<div class="empty-hint">下の倉庫から10個タップするか「自動投入」を押してください</div>`;
    } else {
      const nextColor = GameData.RARITIES[GameData.RARITIES[tradeRarity].next].color;
      outEl.innerHTML = outcomes.map(o => `
        <div class="outcome-row" style="border-left-color:${nextColor}">
          <span>${o.skinDef.weapon} | <strong>${o.skinDef.name}</strong> (${o.predWear} ${o.predFloat.toFixed(3)})</span>
          <span class="outcome-prob">${(o.prob * 100).toFixed(1)}%</span>
        </div>
      `).join('');
    }

    document.getElementById('btn-trade-exec').disabled = tradeSelectedIds.length !== 10;

    // Source grid
    const eligible = getTradeEligibleItems().sort((a, b) => a.baseValue - b.baseValue);
    const srcGrid = document.getElementById('trade-source-grid');
    if (eligible.length === 0) {
      srcGrid.innerHTML = `<div class="empty-hint">このレアリティの未ロック素材がありません</div>`;
    } else {
      srcGrid.innerHTML = eligible.map(i => renderSkinCardHTML(i, tradeSelectedIds.includes(i.uid) ? 'selected' : '')).join('');
    }
  }

  function renderUpgrader() {
    updateUpgraderWheel();
    const selBox = document.getElementById('upgrader-selected');
    const item = state.inventory.find(i => i.uid === upgraderSelectedId && !i.locked);
    if (!item) {
      upgraderSelectedId = null;
      selBox.innerHTML = `<div class="empty-hint">賭けるスキンを下から1つ選択してください</div>`;
      document.getElementById('btn-upgrade-spin').disabled = true;
    } else {
      const def = GameData.getSkin(item.skinId);
      const val = getLiveSellPrice(item);
      selBox.innerHTML = `
        <div style="font-size:12px;font-weight:800">${def.weapon} | ${def.name} (${item.wear})</div>
        <div style="font-size:12px;color:#4ade80;margin-top:3px">賭け金価値 ${fmtMoney(val)} → 成功目標 <strong>${fmtMoney(val * upgraderMult)}</strong></div>
      `;
      document.getElementById('btn-upgrade-spin').disabled = upgraderSpinning;
    }

    const eligible = state.inventory.filter(i => !i.locked).sort((a, b) => getLiveSellPrice(b) - getLiveSellPrice(a));
    const grid = document.getElementById('upgrader-source-grid');
    if (eligible.length === 0) {
      grid.innerHTML = `<div class="empty-hint">賭けられる未ロックのスキンがありません</div>`;
    } else {
      grid.innerHTML = eligible.map(i => renderSkinCardHTML(i, i.uid === upgraderSelectedId ? 'selected' : '')).join('');
    }
  }

  function renderMarket() {
    document.getElementById('market-timer').textContent = `${marketCountdown}s`;
    const hasScanner = (state.upgrades.floatScanner || 0) > 0;
    const listEl = document.getElementById('market-list');

    listEl.innerHTML = marketListings.map(entry => {
      const item = entry.instance;
      const def = GameData.getSkin(item.skinId);
      const spec = getSpecialTag(item);
      const realVal = getLiveSellPrice(item);
      const isBargain = realVal > entry.askPrice * 1.3;
      const showHint = hasScanner && isBargain && !entry.sold;

      return `
        <div class="market-row r-${def.rarity} ${showHint ? 'snipe-highlight' : ''}">
          ${showHint ? `<div class="snipe-badge">SNIPE! 査定 ${fmtMoney(realVal)}</div>` : ''}
          <div class="market-svg">${WeaponSVG.render(def, item)}</div>
          <div class="market-info">
            <div class="market-name">${item.stattrak ? `<span class="st-tag">ST </span>` : ''}${def.weapon} | ${def.name}</div>
            <div class="market-meta">
              <span class="wear-tag">${item.wear}</span>
              <span>Float ${fmtFloat(item.float)}</span>
              ${spec ? `<span class="pattern-pill ${spec.css}">${spec.label}</span>` : ''}
            </div>
          </div>
          <button class="market-buy-btn" data-buy="${entry.id}" ${entry.sold || state.balance < entry.askPrice ? 'disabled' : ''}>
            ${entry.sold ? 'SOLD' : fmtMoney(entry.askPrice)}
          </button>
        </div>
      `;
    }).join('');
  }

  function renderSkills() {
    document.getElementById('stat-lifetime').textContent = fmtMoney(state.lifetimeValue);
    const rank = getRank();
    const next = getNextRank();
    document.getElementById('rank-card-name').textContent = `${rank.icon} ${rank.name}`;
    document.getElementById('rank-perks').textContent = `特典: ${rank.perk}`;

    if (next) {
      document.getElementById('rank-card-next').textContent = `次ランク (${next.name}): ${fmtMoney(next.threshold)}`;
      const pct = Math.min(100, ((state.lifetimeValue - rank.threshold) / (next.threshold - rank.threshold)) * 100);
      document.getElementById('rank-progress-fill').style.width = `${Math.max(0, pct).toFixed(1)}%`;
    } else {
      document.getElementById('rank-card-next').textContent = 'MAX RANK';
      document.getElementById('rank-progress-fill').style.width = '100%';
    }

    // Debt card
    const debtCard = document.getElementById('debt-card');
    if (state.debt > 0) {
      debtCard.classList.remove('hidden');
      document.getElementById('debt-card-amount').textContent = fmtMoney(state.debt);
      document.getElementById('btn-repay-debt').disabled = state.balance < state.debt;
    } else {
      debtCard.classList.add('hidden');
    }

    const listEl = document.getElementById('upgrade-list');
    listEl.innerHTML = GameData.UPGRADES.map(u => {
      const lv = state.upgrades[u.id] || 0;
      const isMax = lv >= u.maxLv;
      const cost = isMax ? 0 : u.costs[lv];
      return `
        <div class="upgrade-row">
          <div>
            <div class="upgrade-title">${u.name}</div>
            <div class="upgrade-desc">${u.desc}</div>
            <div class="upgrade-lv">${u.lvText(lv)} (${lv}/${u.maxLv})</div>
          </div>
          <button class="upgrade-buy" data-upgrade="${u.id}" ${isMax || state.balance < cost ? 'disabled' : ''}>
            ${isMax ? 'MAX' : fmtMoney(cost)}
          </button>
        </div>
      `;
    }).join('');
  }

  function renderAll() {
    renderHeader();
    renderTicker();
    renderCaseSelector();
    if (currentTab === 'inv') renderInventory();
    if (currentTab === 'trade') { renderTradeUp(); renderUpgrader(); }
    if (currentTab === 'market') renderMarket();
    if (currentTab === 'skills') renderSkills();
  }

  // === MODALS: INSPECT / CASE CONTENTS / COLLECTION ===
  function openInspectModal(uid) {
    const item = state.inventory.find(i => i.uid === uid) || state.recentPulls.find(i => i.uid === uid);
    if (!item) return;
    const inInv = state.inventory.some(i => i.uid === uid);
    const def = GameData.getSkin(item.skinId);
    const wearInfo = GameData.getWearInfo(item.float);
    const sellVal = getLiveSellPrice(item);
    const spec = getSpecialTag(item);
    const pct = Math.min(100, Math.max(0, item.float * 100));

    const body = document.getElementById('inspect-body');
    body.innerHTML = `
      <div class="reveal-item-box r-${def.rarity}" style="margin-bottom:12px">
        ${spec ? `<div class="pattern-pill ${spec.css}" style="display:inline-block;padding:3px 9px;font-size:10px;margin-bottom:6px">★ ${spec.label}</div>` : ''}
        <div class="reveal-svg">${WeaponSVG.render(def, item)}</div>
        <div class="reveal-name">${item.stattrak ? `<span class="st-tag">StatTrak™ </span>` : ''}${def.weapon} | ${def.name}</div>
        <div class="reveal-sub">${GameData.RARITIES[def.rarity].label} • ${wearInfo.name} (${wearInfo.code})</div>
        <div class="reveal-sub">Float: <strong>${fmtFloat(item.float)}</strong> ${item.pattern ? `• ${item.pattern.label}` : ''}</div>
        <div class="float-bar-wrap">
          <div class="float-bar"><div class="float-marker" style="left:${pct}%"></div></div>
        </div>
        <div class="reveal-price">${fmtMoney(sellVal)}</div>
      </div>
      ${inInv ? `
        <div style="display:flex;gap:8px">
          <button class="ghost-btn" style="flex:1" id="inspect-lock-btn">${item.locked ? '🔓 ロック解除' : '🔒 お気に入りロック'}</button>
          <button class="primary-cta" style="flex:1.4" id="inspect-sell-btn" ${item.locked ? 'disabled' : ''}>売却 ${fmtMoney(sellVal)}</button>
        </div>
      ` : `<div class="empty-hint">このアイテムは既に倉庫にありません</div>`}
    `;

    document.getElementById('inspect-modal').classList.remove('hidden');

    if (inInv) {
      document.getElementById('inspect-lock-btn').onclick = () => {
        item.locked = !item.locked;
        if (item.locked) {
          tradeSelectedIds = tradeSelectedIds.filter(id => id !== item.uid);
          if (upgraderSelectedId === item.uid) upgraderSelectedId = null;
        }
        saveState();
        openInspectModal(uid);
        renderAll();
      };
      document.getElementById('inspect-sell-btn').onclick = () => {
        sellItemByUid(item.uid);
        document.getElementById('inspect-modal').classList.add('hidden');
      };
    }
  }

  function openCaseContentsModal() {
    const c = GameData.getCase(state.activeCaseId);
    const skins = GameData.SKINS
      .filter(s => s.caseId === c.id)
      .sort((a, b) => GameData.RARITIES[b.rarity].order - GameData.RARITIES[a.rarity].order);

    document.getElementById('info-modal-title').textContent = `${c.name} 中身一覧`;
    document.getElementById('info-modal-body').innerHTML = skins.map(s => `
      <div class="market-row r-${s.rarity}" style="padding:7px 9px">
        <div class="market-svg" style="width:54px;height:34px">${WeaponSVG.render(s)}</div>
        <div class="market-info">
          <div class="market-name">${s.weapon} | ${s.name}</div>
          <div class="market-meta">
            <span>基準価格 ${fmtMoney(s.basePrice)}</span>
            ${s.canPattern ? `<span class="pattern-pill fullfade">レアパターン有</span>` : ''}
          </div>
        </div>
        <div style="font-size:10px;font-weight:800;color:${GameData.RARITIES[s.rarity].color}">${GameData.RARITIES[s.rarity].jp}</div>
      </div>
    `).join('');
    document.getElementById('info-modal').classList.remove('hidden');
  }

  function openCollectionModal() {
    const total = GameData.SKINS.length;
    const found = Object.keys(state.discovered).length;
    document.getElementById('info-modal-title').textContent = `コレクション図鑑 (${found}/${total})`;

    const sorted = [...GameData.SKINS].sort((a, b) => GameData.RARITIES[b.rarity].order - GameData.RARITIES[a.rarity].order);
    document.getElementById('info-modal-body').innerHTML = sorted.map(s => {
      const rec = state.discovered[s.id];
      return `
        <div class="market-row r-${s.rarity}" style="padding:7px 9px;opacity:${rec ? 1 : 0.35}">
          <div class="market-svg" style="width:54px;height:34px">${WeaponSVG.render(s)}</div>
          <div class="market-info">
            <div class="market-name">${rec ? `${s.weapon} | ${s.name}` : '??? (未発見)'}</div>
            <div class="market-meta">
              ${rec ? `<span>獲得 ${rec.count}回 • 最良Float ${rec.bestFloat.toFixed(4)}</span>` : `<span>${GameData.getCase(s.caseId).short} ケース</span>`}
            </div>
          </div>
          ${rec && rec.hasSpecial ? `<span class="pattern-pill bluegem">★神個体</span>` : ''}
        </div>
      `;
    }).join('');
    document.getElementById('info-modal').classList.remove('hidden');
  }

  // === EVENT WIRING ===
  function bindEvents() {
    // Bottom nav tabs
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isSpinning) return;
        currentTab = btn.dataset.tab;
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${currentTab}`));
        if (currentTab === 'market') document.getElementById('market-dot').classList.add('hidden');
        renderAll();
      });
    });

    // Header actions
    document.getElementById('btn-sound').addEventListener('click', () => {
      state.muted = !state.muted;
      SoundFX.setMuted(state.muted);
      saveState();
      renderHeader();
    });

    document.getElementById('btn-collection').addEventListener('click', openCollectionModal);
    document.getElementById('rank-badge').addEventListener('click', openCollectionModal);

    // Case selector
    document.getElementById('case-selector').addEventListener('click', (e) => {
      if (isSpinning) return;
      const tab = e.target.closest('.case-tab');
      if (!tab) return;
      const caseDef = GameData.getCase(tab.dataset.case);
      if (getRank().level < caseDef.minRank) {
        toast(`🔒 ${GameData.RANKS[caseDef.minRank].name} 到達で解放！`, 'bad');
        return;
      }
      state.activeCaseId = caseDef.id;
      saveState();
      renderCaseSelector();
      populateIdleReels();
    });

    // Multi-open toggle
    document.getElementById('multi-toggle').addEventListener('click', (e) => {
      if (isSpinning) return;
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      const n = Number(btn.dataset.count);
      const maxMulti = 1 + (state.upgrades.multiOpen || 0);
      if (n > maxMulti) {
        toast('「強化」タブでマルチ開封スロットを解放してください！', 'bad');
        return;
      }
      state.multiCount = n;
      saveState();
      renderCaseSelector();
      populateIdleReels();
    });

    // Turbo toggle
    const turboEl = document.getElementById('turbo-toggle');
    turboEl.checked = !!state.turbo;
    turboEl.addEventListener('change', () => {
      state.turbo = turboEl.checked;
      saveState();
    });

    document.getElementById('btn-case-contents').addEventListener('click', openCaseContentsModal);
    document.getElementById('btn-open-case').addEventListener('click', openCaseAction);

    // Bailout loan
    document.getElementById('btn-take-loan').addEventListener('click', () => {
      state.balance = Number((state.balance + 15).toFixed(2));
      state.debt = Number((state.debt + 18).toFixed(2));
      SoundFX.cash();
      toast('スポンサー融資 $15.00 を受け取りました（借金 +$18.00）', 'good');
      saveState();
      renderAll();
    });

    // Recent pulls inspect
    document.getElementById('recent-strip').addEventListener('click', (e) => {
      const chip = e.target.closest('.recent-chip');
      if (chip) openInspectModal(chip.dataset.inspect);
    });

    // Reveal modal actions
    document.getElementById('btn-reveal-keep').addEventListener('click', () => {
      document.getElementById('reveal-modal').classList.add('hidden');
      pendingRevealItems = [];
    });

    document.getElementById('btn-reveal-sell-all').addEventListener('click', () => {
      let sum = 0;
      pendingRevealItems.forEach(item => { sum += sellItemByUid(item.uid, true); });
      pendingRevealItems = [];
      document.getElementById('reveal-modal').classList.add('hidden');
      SoundFX.cash();
      toast(`一括売却 +${fmtMoney(sum)}`, 'good');
      saveState();
      renderAll();
    });

    // Inventory filters & sort & actions
    document.getElementById('inv-filters').addEventListener('click', (e) => {
      const ch = e.target.closest('.chip');
      if (!ch) return;
      invFilter = ch.dataset.filter;
      document.querySelectorAll('#inv-filters .chip').forEach(c => c.classList.toggle('active', c === ch));
      renderInventory();
    });

    document.getElementById('inv-sort').addEventListener('change', (e) => {
      invSort = e.target.value;
      renderInventory();
    });

    document.getElementById('inv-grid').addEventListener('click', (e) => {
      const card = e.target.closest('.skin-card');
      if (card) openInspectModal(card.dataset.uid);
    });

    document.getElementById('btn-sell-blues').addEventListener('click', () => {
      const targets = state.inventory.filter(i => !i.locked && GameData.getSkin(i.skinId).rarity === 'blue' && !getSpecialTag(i));
      if (targets.length === 0) { toast('売却できる通常の青スキンがありません'); return; }
      let sum = 0;
      targets.forEach(t => { sum += sellItemByUid(t.uid, true); });
      SoundFX.cash();
      toast(`青スキン ${targets.length}個を売却 +${fmtMoney(sum)}`, 'good');
      saveState();
      renderAll();
    });

    document.getElementById('btn-sell-all-unlocked').addEventListener('click', () => {
      const targets = state.inventory.filter(i => !i.locked);
      if (targets.length === 0) { toast('未ロックのスキンがありません'); return; }
      if (!confirm(`未ロックのスキン ${targets.length}個をすべて売却しますか？`)) return;
      let sum = 0;
      targets.forEach(t => { sum += sellItemByUid(t.uid, true); });
      SoundFX.cash();
      toast(`${targets.length}個を売却 +${fmtMoney(sum)}`, 'good');
      saveState();
      renderAll();
    });

    // Trade / Upgrader subtabs
    document.querySelectorAll('.subtab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.subtab-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.subpanel').forEach(p => p.classList.toggle('active', p.id === `sub-${btn.dataset.sub}`));
        renderTradeUp();
        renderUpgrader();
      });
    });

    // Trade-Up rarity tabs
    document.getElementById('trade-rarity-row').addEventListener('click', (e) => {
      const ch = e.target.closest('.chip');
      if (!ch) return;
      tradeRarity = ch.dataset.tr;
      tradeSelectedIds = [];
      document.querySelectorAll('#trade-rarity-row .chip').forEach(c => c.classList.toggle('active', c === ch));
      renderTradeUp();
    });

    document.getElementById('trade-slots').addEventListener('click', (e) => {
      const slot = e.target.closest('.trade-slot.filled');
      if (!slot) return;
      tradeSelectedIds = tradeSelectedIds.filter(id => id !== slot.dataset.removeUid);
      renderTradeUp();
    });

    document.getElementById('trade-source-grid').addEventListener('click', (e) => {
      const card = e.target.closest('.skin-card');
      if (!card) return;
      const uid = card.dataset.uid;
      if (tradeSelectedIds.includes(uid)) {
        tradeSelectedIds = tradeSelectedIds.filter(id => id !== uid);
      } else if (tradeSelectedIds.length < 10) {
        tradeSelectedIds.push(uid);
      } else {
        toast('すでに10個選択されています');
      }
      renderTradeUp();
    });

    document.getElementById('btn-trade-autofill-cheap').addEventListener('click', () => {
      const list = getTradeEligibleItems().sort((a, b) => a.baseValue - b.baseValue);
      tradeSelectedIds = list.slice(0, 10).map(i => i.uid);
      renderTradeUp();
    });

    document.getElementById('btn-trade-autofill-low').addEventListener('click', () => {
      const list = getTradeEligibleItems().sort((a, b) => a.float - b.float);
      tradeSelectedIds = list.slice(0, 10).map(i => i.uid);
      renderTradeUp();
    });

    document.getElementById('btn-trade-clear').addEventListener('click', () => {
      tradeSelectedIds = [];
      renderTradeUp();
    });

    document.getElementById('btn-trade-exec').addEventListener('click', executeTradeUp);

    // Upgrader controls
    document.getElementById('mult-selector').addEventListener('click', (e) => {
      if (upgraderSpinning) return;
      const ch = e.target.closest('.chip');
      if (!ch) return;
      upgraderMult = Number(ch.dataset.mult);
      document.querySelectorAll('#mult-selector .chip').forEach(c => c.classList.toggle('active', c === ch));
      renderUpgrader();
    });

    document.getElementById('upgrader-source-grid').addEventListener('click', (e) => {
      if (upgraderSpinning) return;
      const card = e.target.closest('.skin-card');
      if (!card) return;
      upgraderSelectedId = card.dataset.uid === upgraderSelectedId ? null : card.dataset.uid;
      renderUpgrader();
    });

    document.getElementById('btn-upgrade-spin').addEventListener('click', spinUpgrader);

    // Market controls
    document.getElementById('market-list').addEventListener('click', (e) => {
      const btn = e.target.closest('.market-buy-btn');
      if (btn && !btn.disabled) buyMarketListing(btn.dataset.buy);
    });

    document.getElementById('btn-market-refresh').addEventListener('click', () => {
      if (state.balance < 1) { toast('更新には $1.00 必要です', 'bad'); return; }
      state.balance = Number((state.balance - 1).toFixed(2));
      saveState();
      refreshMarket();
      renderHeader();
    });

    // Skills & Debt
    document.getElementById('upgrade-list').addEventListener('click', (e) => {
      const btn = e.target.closest('.upgrade-buy');
      if (!btn || btn.disabled) return;
      const u = GameData.UPGRADES.find(x => x.id === btn.dataset.upgrade);
      const lv = state.upgrades[u.id] || 0;
      if (lv >= u.maxLv) return;
      const cost = u.costs[lv];
      if (state.balance < cost) return;

      state.balance = Number((state.balance - cost).toFixed(2));
      state.upgrades[u.id] = lv + 1;
      SoundFX.upgradeWin();
      toast(`⚡ ${u.name} Lv.${lv + 1} 解放！`, 'gold');
      saveState();
      renderAll();
    });

    document.getElementById('btn-repay-debt').addEventListener('click', () => {
      if (state.balance < state.debt) return;
      state.balance = Number((state.balance - state.debt).toFixed(2));
      state.debt = 0;
      SoundFX.cash();
      toast('借金を完済しました！', 'good');
      saveState();
      renderAll();
    });

    document.getElementById('btn-reset-save').addEventListener('click', () => {
      if (!confirm('本当にセーブデータを初期化しますか？')) return;
      localStorage.removeItem(SAVE_KEY);
      state = defaultState();
      tradeSelectedIds = [];
      upgraderSelectedId = null;
      refreshMarket();
      populateIdleReels();
      renderAll();
      toast('データを初期化しました');
    });

    // Modal close buttons & backdrop clicks
    document.getElementById('btn-inspect-close').addEventListener('click', () => {
      document.getElementById('inspect-modal').classList.add('hidden');
    });
    document.getElementById('btn-info-close').addEventListener('click', () => {
      document.getElementById('info-modal').classList.add('hidden');
    });
    ['inspect-modal', 'info-modal'].forEach(id => {
      document.getElementById(id).addEventListener('click', (e) => {
        if (e.target.id === id) e.target.classList.add('hidden');
      });
    });
  }

  // === INIT ===
  function init() {
    SoundFX.setMuted(state.muted);
    bindEvents();
    refreshMarket();
    populateIdleReels();
    renderAll();

    // Live market countdown ticker (1s)
    setInterval(() => {
      marketCountdown -= 1;
      if (marketCountdown <= 0) {
        refreshMarket();
      } else if (currentTab === 'market') {
        document.getElementById('market-timer').textContent = `${marketCountdown}s`;
      }
    }, 1000);
  }

  init();
})();
