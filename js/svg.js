// Procedural Tactical Weapon SVG Renderer with Skins, Patterns & Float Wear
const WeaponSVG = (() => {
  let uid = 0;

  // Clean silhouettes in a 160x80 viewBox
  const SHAPES = {
    pistol: `
      <path d="M34 26 L116 26 L122 33 L118 42 L74 42 L68 50 L54 50 L46 68 L30 66 L38 42 L30 38 Z" />
      <rect x="44" y="21" width="66" height="5" rx="1.5" opacity="0.65" />
    `,
    smg: `
      <path d="M22 30 L114 28 L126 32 L134 32 L134 38 L120 39 L114 45 L88 45 L84 65 L73 65 L75 45 L56 45 L48 63 L36 62 L42 44 L22 42 Z" />
      <rect x="46" y="22" width="44" height="5" rx="1.5" opacity="0.6" />
    `,
    rifle: `
      <path d="M12 36 L44 33 L54 27 L112 27 L122 31 L148 31 L148 36 L120 38 L112 43 L92 43 L98 66 L85 68 L79 44 L60 44 L54 60 L43 59 L47 43 L14 50 Z" />
      <rect x="64" y="21" width="32" height="5" rx="1.5" opacity="0.65" />
    `,
    sniper: `
      <path d="M8 38 L42 35 L52 30 L102 30 L112 32 L154 32 L154 36 L112 37 L102 42 L84 42 L82 54 L72 54 L73 42 L56 42 L48 58 L38 57 L43 44 L10 50 Z" />
      <rect x="60" y="19" width="38" height="7" rx="3" opacity="0.9" />
      <rect x="68" y="26" width="4" height="5" opacity="0.7" />
      <rect x="86" y="26" width="4" height="5" opacity="0.7" />
    `,
    karambit: `
      <path d="M36 52 C32 32, 54 16, 86 16 C112 16, 130 28, 138 42 C122 34, 102 30, 82 34 C66 37, 56 46, 52 56 Z" />
      <circle cx="38" cy="56" r="10" fill="none" stroke-width="5" stroke="currentColor" />
    `,
    butterfly: `
      <path d="M24 38 L78 30 L142 26 L132 42 L78 44 L24 48 Z" />
      <path d="M24 34 L74 26 L74 33 L24 40 Z" opacity="0.65" />
      <path d="M24 49 L74 44 L74 51 L24 55 Z" opacity="0.65" />
    `,
    bayonet: `
      <path d="M18 42 L58 38 L62 32 L68 32 L68 48 L62 48 L58 44 L18 46 Z" opacity="0.7" />
      <path d="M68 34 L144 33 L130 46 L68 46 Z" />
    `,
    gloves: `
      <path d="M34 58 L30 34 L42 22 L52 24 L56 18 L66 20 L70 16 L80 20 L84 26 L92 30 L88 58 Z" />
      <path d="M98 58 L94 34 L106 22 L116 24 L120 18 L130 20 L134 26 L142 32 L138 58 Z" opacity="0.85" />
    `
  };

  function getGradientDef(id, palette, pattern) {
    if (pattern && pattern.type === 'bluegem') {
      return `
        <linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="30%">
          <stop offset="0%" stop-color="#0284c7" />
          <stop offset="55%" stop-color="#38bdf8" />
          <stop offset="85%" stop-color="#0ea5e9" />
          <stop offset="100%" stop-color="#f59e0b" />
        </linearGradient>`;
    }
    if (pattern && pattern.type === 'sapphire') {
      return `
        <linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#1e3a8a" />
          <stop offset="50%" stop-color="#3b82f6" />
          <stop offset="100%" stop-color="#60a5fa" />
        </linearGradient>`;
    }
    if (pattern && pattern.type === 'ruby') {
      return `
        <linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#7f1d1d" />
          <stop offset="50%" stop-color="#ef4444" />
          <stop offset="100%" stop-color="#fca5a5" />
        </linearGradient>`;
    }
    if (pattern && pattern.type === 'blackpearl') {
      return `
        <linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#1e1b4b" />
          <stop offset="45%" stop-color="#6b21a8" />
          <stop offset="100%" stop-color="#0f172a" />
        </linearGradient>`;
    }
    if (pattern && pattern.type === 'fullfade') {
      return `
        <linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#7c3aed" />
          <stop offset="35%" stop-color="#ec4899" />
          <stop offset="70%" stop-color="#f59e0b" />
          <stop offset="100%" stop-color="#fde047" />
        </linearGradient>`;
    }
    const c1 = (palette && palette[0]) || '#64748b';
    const c2 = (palette && palette[1]) || '#cbd5e1';
    const c3 = (palette && palette[2]) || c1;
    return `
      <linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}" />
        <stop offset="55%" stop-color="${c2}" />
        <stop offset="100%" stop-color="${c3}" />
      </linearGradient>`;
  }

  function render(skinDef, instance = null) {
    const id = `wg-${++uid}`;
    const shape = SHAPES[skinDef.svgType] || SHAPES.rifle;
    const pattern = instance ? instance.pattern : null;
    const floatVal = instance ? instance.float : 0.1;
    const grad = getGradientDef(id, skinDef.colors, pattern);

    // Subtle wear overlay for high float (Battle-Scarred / Well-Worn)
    let wearOverlay = '';
    if (floatVal > 0.38) {
      const op = Math.min(0.45, (floatVal - 0.35) * 0.7);
      wearOverlay = `
        <g stroke="#0b0e14" stroke-width="2" opacity="${op.toFixed(2)}">
          <line x1="40" y1="22" x2="55" y2="55" />
          <line x1="78" y1="20" x2="96" y2="56" />
          <line x1="110" y1="24" x2="122" y2="52" />
        </g>`;
    }

    const strokeColor = pattern && pattern.tier === 'mythic' ? '#ffffff' : 'rgba(255,255,255,0.22)';
    return `
      <svg viewBox="0 0 160 80" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>${grad}</defs>
        <g fill="url(#${id})" stroke="${strokeColor}" stroke-width="1.3" color="url(#${id})">
          ${shape}
        </g>
        ${wearOverlay}
      </svg>`;
  }

  return { render };
})();
