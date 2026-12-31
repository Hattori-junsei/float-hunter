// Master Data: Cases, Skins, Rarities, Float Rules, Patterns, Ranks, Upgrades, Market Trends
const GameData = (() => {
  const RARITIES = {
    blue:   { key: 'blue',   label: 'Mil-Spec',   jp: '青',    color: '#4b69ff', weight: 79.92, order: 1, next: 'purple' },
    purple: { key: 'purple', label: 'Restricted', jp: '紫',    color: '#8847ff', weight: 15.98, order: 2, next: 'pink' },
    pink:   { key: 'pink',   label: 'Classified', jp: 'ピンク', color: '#d32ce6', weight: 3.20,  order: 3, next: 'red' },
    red:    { key: 'red',    label: 'Covert',     jp: '赤',    color: '#eb4b4b', weight: 0.64,  order: 4, next: null },
    gold:   { key: 'gold',   label: '★ Rare',     jp: '金',    color: '#ffd700', weight: 0.26,  order: 5, next: null }
  };

  const CASES = [
    {
      id: 'alpha',
      name: 'OPERATION ALPHA',
      short: 'ALPHA',
      icon: '📦',
      price: 2.50,
      minRank: 0,
      desc: '入門ケース・王道ライフル＆クラシックナイフ'
    },
    {
      id: 'neon',
      name: 'NEON SYNDICATE',
      short: 'NEON',
      icon: '⚡',
      price: 6.50,
      minRank: 1,
      desc: 'サイバー＆フェード特化・Full Fade狙い'
    },
    {
      id: 'chroma',
      name: 'CHROMA VAULT',
      short: 'CHROMA',
      icon: '💎',
      price: 15.00,
      minRank: 2,
      desc: 'Blue Gem＆ドップラー(Ruby/Sapphire)排出'
    },
    {
      id: 'bravo',
      name: 'BRAVO LEGACY',
      short: 'BRAVO',
      icon: '🔥',
      price: 45.00,
      minRank: 3,
      desc: '絶版ハイリスク・超プレミア赤枠多数'
    },
    {
      id: 'sovereign',
      name: 'DRAGON SOVEREIGN',
      short: 'DRAGON',
      icon: '👑',
      price: 160.00,
      minRank: 4,
      desc: '富豪専用・伝説級AWP＆神話ナイフ直撃'
    }
  ];

  // Weapon categories for Market Trends
  // cat: 'pistol' | 'smg' | 'rifle' | 'sniper' | 'knife'
  const SKINS = [
    // === CASE 1: OPERATION ALPHA ($2.50) ===
    { id: 'al_b1', caseId: 'alpha', rarity: 'blue',   weapon: 'Glock-18',     name: 'Carbon Grid',    basePrice: 0.45, minFloat: 0.00, maxFloat: 0.70, svgType: 'pistol', cat: 'pistol', colors: ['#334155', '#64748b', '#1e293b'] },
    { id: 'al_b2', caseId: 'alpha', rarity: 'blue',   weapon: 'MP9',          name: 'Sandstorm',      basePrice: 0.50, minFloat: 0.06, maxFloat: 0.80, svgType: 'smg',    cat: 'smg',    colors: ['#a16207', '#eab308', '#713f12'] },
    { id: 'al_b3', caseId: 'alpha', rarity: 'blue',   weapon: 'USP-S',        name: 'Night Ops',      basePrice: 0.65, minFloat: 0.00, maxFloat: 0.60, svgType: 'pistol', cat: 'pistol', colors: ['#1e3a5f', '#38bdf8', '#0f172a'] },
    { id: 'al_b4', caseId: 'alpha', rarity: 'blue',   weapon: 'P90',          name: 'Cobalt Core',    basePrice: 0.55, minFloat: 0.00, maxFloat: 0.75, svgType: 'smg',    cat: 'smg',    colors: ['#1d4ed8', '#60a5fa', '#1e3a8a'] },
    { id: 'al_p1', caseId: 'alpha', rarity: 'purple', weapon: 'Desert Eagle', name: 'Crimson Web',    basePrice: 2.80, minFloat: 0.06, maxFloat: 0.80, svgType: 'pistol', cat: 'pistol', colors: ['#991b1b', '#ef4444', '#1f2937'] },
    { id: 'al_p2', caseId: 'alpha', rarity: 'purple', weapon: 'M4A1-S',       name: 'Dark Alloy',     basePrice: 3.10, minFloat: 0.00, maxFloat: 0.70, svgType: 'rifle',  cat: 'rifle',  colors: ['#475569', '#94a3b8', '#f59e0b'] },
    { id: 'al_p3', caseId: 'alpha', rarity: 'purple', weapon: 'AK-47',        name: 'Redline',        basePrice: 4.20, minFloat: 0.10, maxFloat: 0.70, svgType: 'rifle',  cat: 'rifle',  colors: ['#18181b', '#ef4444', '#27272a'] },
    { id: 'al_k1', caseId: 'alpha', rarity: 'pink',   weapon: 'AWP',          name: 'Electric Hive',  basePrice: 14.0, minFloat: 0.00, maxFloat: 0.40, svgType: 'sniper', cat: 'sniper', colors: ['#ea580c', '#38bdf8', '#7c3aed'] },
    { id: 'al_k2', caseId: 'alpha', rarity: 'pink',   weapon: 'M4A4',         name: 'Asiimov Proto',  basePrice: 18.0, minFloat: 0.18, maxFloat: 0.99, svgType: 'rifle',  cat: 'rifle',  colors: ['#f8fafc', '#f97316', '#1e293b'] },
    { id: 'al_r1', caseId: 'alpha', rarity: 'red',    weapon: 'AK-47',        name: 'Vulcan',         basePrice: 68.0, minFloat: 0.00, maxFloat: 0.90, svgType: 'rifle',  cat: 'rifle',  colors: ['#0284c7', '#f8fafc', '#0f172a'] },
    { id: 'al_r2', caseId: 'alpha', rarity: 'red',    weapon: 'AWP',          name: 'Hyper Beast',    basePrice: 82.0, minFloat: 0.00, maxFloat: 1.00, svgType: 'sniper', cat: 'sniper', colors: ['#db2777', '#22d3ee', '#f97316'] },
    { id: 'al_g1', caseId: 'alpha', rarity: 'gold',   weapon: '★ Karambit',   name: 'Slaughter',      basePrice: 360,  minFloat: 0.01, maxFloat: 0.26, svgType: 'karambit', cat: 'knife', colors: ['#991b1b', '#f87171', '#450a0a'] },
    { id: 'al_g2', caseId: 'alpha', rarity: 'gold',   weapon: '★ Bayonet',    name: 'Tiger Tooth',    basePrice: 310,  minFloat: 0.00, maxFloat: 0.08, svgType: 'bayonet',  cat: 'knife', colors: ['#f59e0b', '#fef08a', '#78350f'] },

    // === CASE 2: NEON SYNDICATE ($6.50) ===
    { id: 'ne_b1', caseId: 'neon', rarity: 'blue',   weapon: 'Glock-18',     name: 'Synthwave',      basePrice: 1.10, minFloat: 0.00, maxFloat: 0.70, svgType: 'pistol', cat: 'pistol', colors: ['#7c3aed', '#ec4899', '#1e1b4b'] },
    { id: 'ne_b2', caseId: 'neon', rarity: 'blue',   weapon: 'MAC-10',       name: 'Neon Rider Jr',  basePrice: 1.25, minFloat: 0.00, maxFloat: 0.75, svgType: 'smg',    cat: 'smg',    colors: ['#ec4899', '#22d3ee', '#312e81'] },
    { id: 'ne_b3', caseId: 'neon', rarity: 'blue',   weapon: 'MP7',          name: 'Cyber Pulse',    basePrice: 1.35, minFloat: 0.00, maxFloat: 0.65, svgType: 'smg',    cat: 'smg',    colors: ['#06b6d4', '#3b82f6', '#0f172a'] },
    { id: 'ne_p1', caseId: 'neon', rarity: 'purple', weapon: 'USP-S',        name: 'Neo-Noir',       basePrice: 7.50, minFloat: 0.00, maxFloat: 0.70, svgType: 'pistol', cat: 'pistol', colors: ['#ec4899', '#60a5fa', '#0f172a'] },
    { id: 'ne_p2', caseId: 'neon', rarity: 'purple', weapon: 'AK-47',        name: 'Neon Revolution',basePrice: 9.20, minFloat: 0.00, maxFloat: 0.80, svgType: 'rifle',  cat: 'rifle',  colors: ['#ec4899', '#4ade80', '#18181b'] },
    { id: 'ne_k1', caseId: 'neon', rarity: 'pink',   weapon: 'Glock-18',     name: 'Fade',           basePrice: 38.0, minFloat: 0.00, maxFloat: 0.08, svgType: 'pistol', cat: 'pistol', canPattern: 'fade', colors: ['#a855f7', '#ec4899', '#f59e0b'] },
    { id: 'ne_k2', caseId: 'neon', rarity: 'pink',   weapon: 'M4A1-S',       name: 'Printstream',    basePrice: 44.0, minFloat: 0.00, maxFloat: 0.80, svgType: 'rifle',  cat: 'rifle',  colors: ['#f8fafc', '#e2e8f0', '#94a3b8'] },
    { id: 'ne_r1', caseId: 'neon', rarity: 'red',    weapon: 'AWP',          name: 'Fade',           basePrice: 185,  minFloat: 0.00, maxFloat: 0.08, svgType: 'sniper', cat: 'sniper', canPattern: 'fade', colors: ['#7c3aed', '#ec4899', '#fde047'] },
    { id: 'ne_r2', caseId: 'neon', rarity: 'red',    weapon: 'M4A4',         name: 'Cyber Emperor',  basePrice: 155,  minFloat: 0.00, maxFloat: 0.80, svgType: 'rifle',  cat: 'rifle',  colors: ['#0284c7', '#fbbf24', '#0f172a'] },
    { id: 'ne_g1', caseId: 'neon', rarity: 'gold',   weapon: '★ Butterfly',  name: 'Fade',           basePrice: 780,  minFloat: 0.00, maxFloat: 0.08, svgType: 'butterfly', cat: 'knife', canPattern: 'fade', colors: ['#7c3aed', '#ec4899', '#fbbf24'] },
    { id: 'ne_g2', caseId: 'neon', rarity: 'gold',   weapon: '★ Sport Gloves', name: 'Vice',         basePrice: 860,  minFloat: 0.06, maxFloat: 0.80, svgType: 'gloves', cat: 'knife', colors: ['#ec4899', '#22d3ee', '#1e293b'] },

    // === CASE 3: CHROMA VAULT ($15.00) ===
    { id: 'ch_b1', caseId: 'chroma', rarity: 'blue',   weapon: 'P250',         name: 'Titanium',       basePrice: 2.60, minFloat: 0.00, maxFloat: 0.70, svgType: 'pistol', cat: 'pistol', colors: ['#64748b', '#e2e8f0', '#334155'] },
    { id: 'ch_b2', caseId: 'chroma', rarity: 'blue',   weapon: 'UMP-45',       name: 'Primal',         basePrice: 2.80, minFloat: 0.00, maxFloat: 0.75, svgType: 'smg',    cat: 'smg',    colors: ['#059669', '#34d399', '#064e3b'] },
    { id: 'ch_b3', caseId: 'chroma', rarity: 'blue',   weapon: 'Five-SeveN',   name: 'Case Hardened',  basePrice: 3.40, minFloat: 0.00, maxFloat: 1.00, svgType: 'pistol', cat: 'pistol', canPattern: 'case_hardened', colors: ['#d97706', '#38bdf8', '#92400e'] },
    { id: 'ch_p1', caseId: 'chroma', rarity: 'purple', weapon: 'Desert Eagle', name: 'Blaze',          basePrice: 22.0, minFloat: 0.00, maxFloat: 0.08, svgType: 'pistol', cat: 'pistol', colors: ['#18181b', '#f97316', '#facc15'] },
    { id: 'ch_p2', caseId: 'chroma', rarity: 'purple', weapon: 'M4A4',         name: 'Chroma Drift',   basePrice: 18.5, minFloat: 0.00, maxFloat: 0.70, svgType: 'rifle',  cat: 'rifle',  colors: ['#6366f1', '#ec4899', '#1e1b4b'] },
    { id: 'ch_k1', caseId: 'chroma', rarity: 'pink',   weapon: 'AK-47',        name: 'Case Hardened',  basePrice: 88.0, minFloat: 0.00, maxFloat: 1.00, svgType: 'rifle',  cat: 'rifle',  canPattern: 'case_hardened', colors: ['#f59e0b', '#38bdf8', '#78350f'] },
    { id: 'ch_k2', caseId: 'chroma', rarity: 'pink',   weapon: 'AWP',          name: 'Chromatic',      basePrice: 76.0, minFloat: 0.00, maxFloat: 0.70, svgType: 'sniper', cat: 'sniper', colors: ['#a855f7', '#38bdf8', '#111827'] },
    { id: 'ch_r1', caseId: 'chroma', rarity: 'red',    weapon: 'M4A1-S',       name: 'Blue Phosphor',  basePrice: 360,  minFloat: 0.00, maxFloat: 0.08, svgType: 'rifle',  cat: 'rifle',  colors: ['#1d4ed8', '#38bdf8', '#1e3a8a'] },
    { id: 'ch_r2', caseId: 'chroma', rarity: 'red',    weapon: 'AK-47',        name: 'Fire Serpent',   basePrice: 420,  minFloat: 0.06, maxFloat: 0.76, svgType: 'rifle',  cat: 'rifle',  colors: ['#15803d', '#facc15', '#14532d'] },
    { id: 'ch_g1', caseId: 'chroma', rarity: 'gold',   weapon: '★ Karambit',   name: 'Doppler',        basePrice: 1450, minFloat: 0.00, maxFloat: 0.08, svgType: 'karambit', cat: 'knife', canPattern: 'doppler', colors: ['#1d4ed8', '#a855f7', '#0f172a'] },
    { id: 'ch_g2', caseId: 'chroma', rarity: 'gold',   weapon: '★ Karambit',   name: 'Case Hardened',  basePrice: 1200, minFloat: 0.00, maxFloat: 1.00, svgType: 'karambit', cat: 'knife', canPattern: 'case_hardened', colors: ['#f59e0b', '#38bdf8', '#78350f'] },

    // === CASE 4: BRAVO LEGACY ($45.00) ===
    { id: 'br_b1', caseId: 'bravo', rarity: 'blue',   weapon: 'USP-S',        name: 'Overgrowth',     basePrice: 7.50, minFloat: 0.06, maxFloat: 0.80, svgType: 'pistol', cat: 'pistol', colors: ['#3f6212', '#84cc16', '#1a2e05'] },
    { id: 'br_b2', caseId: 'bravo', rarity: 'blue',   weapon: 'P90',          name: 'Emerald Dragon', basePrice: 9.00, minFloat: 0.06, maxFloat: 0.52, svgType: 'smg',    cat: 'smg',    colors: ['#047857', '#34d399', '#064e3b'] },
    { id: 'br_p1', caseId: 'bravo', rarity: 'purple', weapon: 'AWP',          name: 'Graphite',       basePrice: 54.0, minFloat: 0.00, maxFloat: 0.12, svgType: 'sniper', cat: 'sniper', colors: ['#27272a', '#71717a', '#09090b'] },
    { id: 'br_p2', caseId: 'bravo', rarity: 'purple', weapon: 'AK-47',        name: 'Hydroponic',     basePrice: 68.0, minFloat: 0.00, maxFloat: 0.80, svgType: 'rifle',  cat: 'rifle',  colors: ['#16a34a', '#f8fafc', '#14532d'] },
    { id: 'br_k1', caseId: 'bravo', rarity: 'pink',   weapon: 'M4A1-S',       name: 'Knight',         basePrice: 240,  minFloat: 0.00, maxFloat: 0.10, svgType: 'rifle',  cat: 'rifle',  colors: ['#18181b', '#eab308', '#09090b'] },
    { id: 'br_k2', caseId: 'bravo', rarity: 'pink',   weapon: 'Desert Eagle', name: 'Emerald Jörmungandr', basePrice: 210, minFloat: 0.00, maxFloat: 0.60, svgType: 'pistol', cat: 'pistol', colors: ['#10b981', '#fde047', '#064e3b'] },
    { id: 'br_r1', caseId: 'bravo', rarity: 'red',    weapon: 'M4A4',         name: 'Howl Legacy',    basePrice: 1180, minFloat: 0.00, maxFloat: 0.40, svgType: 'rifle',  cat: 'rifle',  colors: ['#dc2626', '#f97316', '#18181b'] },
    { id: 'br_r2', caseId: 'bravo', rarity: 'red',    weapon: 'AK-47',        name: 'Wild Lotus',     basePrice: 1350, minFloat: 0.00, maxFloat: 1.00, svgType: 'rifle',  cat: 'rifle',  colors: ['#16a34a', '#f43f5e', '#f59e0b'] },
    { id: 'br_g1', caseId: 'bravo', rarity: 'gold',   weapon: '★ Butterfly',  name: 'Doppler',        basePrice: 3600, minFloat: 0.00, maxFloat: 0.08, svgType: 'butterfly', cat: 'knife', canPattern: 'doppler', colors: ['#2563eb', '#9333ea', '#0f172a'] },
    { id: 'br_g2', caseId: 'bravo', rarity: 'gold',   weapon: '★ Sport Gloves', name: 'Pandora Box',  basePrice: 4200, minFloat: 0.06, maxFloat: 0.80, svgType: 'gloves', cat: 'knife', colors: ['#7c3aed', '#38bdf8', '#1e1b4b'] },

    // === CASE 5: DRAGON SOVEREIGN ($160.00) ===
    { id: 'dr_b1', caseId: 'sovereign', rarity: 'blue',   weapon: 'USP-S',      name: 'Royal Guard',   basePrice: 28.0, minFloat: 0.00, maxFloat: 0.50, svgType: 'pistol', cat: 'pistol', colors: ['#eab308', '#1e293b', '#854d0e'] },
    { id: 'dr_b2', caseId: 'sovereign', rarity: 'blue',   weapon: 'MP9',        name: 'Gold Arabesque',basePrice: 34.0, minFloat: 0.00, maxFloat: 0.70, svgType: 'smg',    cat: 'smg',    colors: ['#f59e0b', '#fef08a', '#78350f'] },
    { id: 'dr_p1', caseId: 'sovereign', rarity: 'purple', weapon: 'AK-47',      name: 'Gold Arabesque',basePrice: 195,  minFloat: 0.00, maxFloat: 0.70, svgType: 'rifle',  cat: 'rifle',  colors: ['#f59e0b', '#fef08a', '#92400e'] },
    { id: 'dr_p2', caseId: 'sovereign', rarity: 'purple', weapon: 'M4A1-S',     name: 'Welcome Jungle',basePrice: 225,  minFloat: 0.00, maxFloat: 1.00, svgType: 'rifle',  cat: 'rifle',  colors: ['#dc2626', '#facc15', '#15803d'] },
    { id: 'dr_k1', caseId: 'sovereign', rarity: 'pink',   weapon: 'AWP',        name: 'Medusa',        basePrice: 820,  minFloat: 0.00, maxFloat: 1.00, svgType: 'sniper', cat: 'sniper', colors: ['#0284c7', '#22d3ee', '#0f172a'] },
    { id: 'dr_k2', caseId: 'sovereign', rarity: 'pink',   weapon: 'AWP',        name: 'The Prince',    basePrice: 910,  minFloat: 0.00, maxFloat: 0.60, svgType: 'sniper', cat: 'sniper', colors: ['#b91c1c', '#fbbf24', '#450a0a'] },
    { id: 'dr_r1', caseId: 'sovereign', rarity: 'red',    weapon: 'AWP',        name: 'Dragon Lore',   basePrice: 4800, minFloat: 0.00, maxFloat: 0.70, svgType: 'sniper', cat: 'sniper', colors: ['#eab308', '#dc2626', '#713f12'] },
    { id: 'dr_r2', caseId: 'sovereign', rarity: 'red',    weapon: 'AWP',        name: 'Gungnir',       basePrice: 5400, minFloat: 0.00, maxFloat: 0.60, svgType: 'sniper', cat: 'sniper', colors: ['#0284c7', '#e0f2fe', '#1e3a8a'] },
    { id: 'dr_g1', caseId: 'sovereign', rarity: 'gold',   weapon: '★ Karambit', name: 'Sovereign Doppler', basePrice: 12500, minFloat: 0.00, maxFloat: 0.08, svgType: 'karambit', cat: 'knife', canPattern: 'doppler', colors: ['#2563eb', '#f59e0b', '#7c3aed'] },
    { id: 'dr_g2', caseId: 'sovereign', rarity: 'gold',   weapon: '★ Butterfly',name: 'Emerald Sovereign', basePrice: 14000, minFloat: 0.00, maxFloat: 0.08, svgType: 'butterfly', cat: 'knife', canPattern: 'doppler', colors: ['#10b981', '#fef08a', '#064e3b'] }
  ];

  const RANKS = [
    { level: 0, name: 'SILVER I',         icon: '◈', threshold: 0,      perk: 'ALPHAケース解放' },
    { level: 1, name: 'GOLD NOVA',        icon: '★', threshold: 120,    perk: 'NEONケース解放' },
    { level: 2, name: 'MASTER GUARDIAN',  icon: '❖', threshold: 650,    perk: 'CHROMAケース解放' },
    { level: 3, name: 'LEGENDARY EAGLE',  icon: '🦅', threshold: 2800,  perk: 'BRAVO絶版ケース解放' },
    { level: 4, name: 'SUPREME MASTER',   icon: '⚜️', threshold: 12000, perk: 'DRAGON SOVEREIGN解放' },
    { level: 5, name: 'GLOBAL ELITE',     icon: '🌐', threshold: 50000, perk: '全売却価格 +10% 永続ボーナス' },
    { level: 6, name: 'FLOAT GOD',        icon: '👑', threshold: 250000,perk: '神話コレクターの称号・全売却 +20%' }
  ];

  const UPGRADES = [
    {
      id: 'multiOpen',
      name: 'マルチ開封スロット',
      desc: 'ケースを同時に2連・3連で開封可能に',
      maxLv: 2,
      costs: [45, 350],
      lvText: (lv) => `現在: ${lv + 1}連まで解放`
    },
    {
      id: 'floatScanner',
      name: 'Floatスキャナー',
      desc: '市場の掘り出し物を緑枠で自動ハイライト＆低Float率微増',
      maxLv: 5,
      costs: [30, 120, 420, 1400, 4500],
      lvText: (lv) => lv === 0 ? '未解放' : `Lv.${lv} (低Float補正 +${lv * 6}%)`
    },
    {
      id: 'broker',
      name: 'ブローカー免許',
      desc: 'スキンの売却価格が永続アップ',
      maxLv: 5,
      costs: [40, 160, 580, 2000, 7000],
      lvText: (lv) => `売却価格 +${lv * 5}%`
    },
    {
      id: 'stattrakMod',
      name: 'StatTrak™ 変調器',
      desc: 'StatTrak™ (価値約2倍) の排出率アップ',
      maxLv: 5,
      costs: [55, 210, 750, 2600, 8500],
      lvText: (lv) => `StatTrak率 ${(10 + lv * 3)}%`
    },
    {
      id: 'goldAura',
      name: 'ゴールド・オーラ',
      desc: '赤・金（ナイフ）の排出確率を底上げ',
      maxLv: 5,
      costs: [90, 380, 1500, 5500, 18000],
      lvText: (lv) => `金/赤 排出ブースト +${lv * 25}%`
    },
    {
      id: 'snipeRadar',
      name: 'スナイプ・レーダー',
      desc: '中古マーケットの出品枠増加＆激レア掘り出し物率アップ',
      maxLv: 4,
      costs: [60, 260, 1100, 4200],
      lvText: (lv) => `出品枠 ${5 + lv}件 / 掘り出し物率UP`
    }
  ];

  const TRENDS = [
    { id: 'calm',   text: '相場は安定中 — 全カテゴリー通常レート', cat: null, mult: 1.0 },
    { id: 'sniper', text: '🔥 メジャー大会でAWP無双！ スナイパー系 +35%', cat: 'sniper', mult: 1.35 },
    { id: 'rifle',  text: '🔥 プロ選手がAK/M4スキンを絶賛！ ライフル系 +30%', cat: 'rifle', mult: 1.30 },
    { id: 'knife',  text: '💎 富裕層コレクター参入！ ナイフ/グローブ +28%', cat: 'knife', mult: 1.28 },
    { id: 'pistol', text: '⚡ エコラウンド流行！ ピストル系 +40%', cat: 'pistol', mult: 1.40 },
    { id: 'smg',    text: '⚡ ラッシュ戦術ブーム！ SMG系 +45%', cat: 'smg', mult: 1.45 }
  ];

  function getSkin(id) {
    return SKINS.find(s => s.id === id);
  }

  function getCase(id) {
    return CASES.find(c => c.id === id);
  }

  function getWearInfo(floatVal) {
    if (floatVal < 0.07) return { code: 'FN', name: 'Factory New', mult: 2.15 };
    if (floatVal < 0.15) return { code: 'MW', name: 'Minimal Wear', mult: 1.45 };
    if (floatVal < 0.38) return { code: 'FT', name: 'Field-Tested', mult: 1.00 };
    if (floatVal < 0.45) return { code: 'WW', name: 'Well-Worn', mult: 0.80 };
    return { code: 'BS', name: 'Battle-Scarred', mult: 0.65 };
  }

  function rollPattern(skinDef) {
    if (!skinDef.canPattern) return null;
    const seed = Math.floor(Math.random() * 1000) + 1;
    if (skinDef.canPattern === 'case_hardened') {
      // ~3% chance of Blue Gem!
      if (seed <= 30 || seed === 661 || seed === 387) {
        return { type: 'bluegem', label: `BLUE GEM #${seed}`, mult: 7.5, css: 'bluegem', tier: 'mythic', seed };
      }
      return { type: 'ch_normal', label: `Pattern #${seed}`, mult: 1.0, css: '', tier: 'normal', seed };
    }
    if (skinDef.canPattern === 'fade') {
      const pct = 80 + Math.floor(Math.random() * 21); // 80 - 100%
      if (pct >= 99) {
        return { type: 'fullfade', label: `FULL FADE ${pct}%`, mult: 2.8, css: 'fullfade', tier: 'rare', seed: pct };
      }
      return { type: 'fade_normal', label: `Fade ${pct}%`, mult: 1.0 + (pct - 80) * 0.015, css: '', tier: 'normal', seed: pct };
    }
    if (skinDef.canPattern === 'doppler') {
      const r = Math.random();
      if (r < 0.025) return { type: 'blackpearl', label: 'BLACK PEARL', mult: 6.5, css: 'blackpearl', tier: 'mythic', seed };
      if (r < 0.08)  return { type: 'sapphire',   label: 'SAPPHIRE',    mult: 4.8, css: 'sapphire',   tier: 'mythic', seed };
      if (r < 0.14)  return { type: 'ruby',       label: 'RUBY',        mult: 4.2, css: 'ruby',       tier: 'mythic', seed };
      const phase = (seed % 4) + 1;
      return { type: 'phase', label: `Phase ${phase}`, mult: 1.0 + (phase === 2 ? 0.2 : 0.05), css: '', tier: 'normal', seed };
    }
    return null;
  }

  return { RARITIES, CASES, SKINS, RANKS, UPGRADES, TRENDS, getSkin, getCase, getWearInfo, rollPattern };
})();
