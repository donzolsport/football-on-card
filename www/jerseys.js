/*
 * Football on Card - Modern Athletic Jersey SVG Renderer
 * Smooth tailored silhouettes, clipped kit patterns, mini geometric crest,
 * subtle stadium lighting — NO back/chest numbers so it never confuses with card count!
 */
(function () {
  let uidCounter = 0;

  // Player kits: [enName, idName, primary, accent, pattern, price]
  const PLAYER_KITS = [
    ["Classic Blue", "Biru Klasik", "#1f5be0", "#ffffff", "band", 0],
    ["Mint Away", "Mint Tandang", "#36d9a8", "#0b1f5c", "chevron", 120],
    ["Sunset Split", "Senja Belah", "#ff7426", "#4b1678", "half", 200],
    ["Crimson Hoops", "Garis Merah", "#e02849", "#ffd21f", "hoop", 250],
    ["Emerald Stripes", "Lurik Zamrud", "#1db954", "#0c2d1c", "stripe", 300],
    ["Royal Sash", "Selempang Ungu", "#6b38e8", "#ffd21f", "sash", 350],
    ["Midnight Cyber", "Biru Malam", "#131b3a", "#38e0ff", "chevron", 450],
    ["Golden Final", "Emas Final", "#f5b800", "#101426", "sash", 600],
    ["Garuda Red", "Merah Putih", "#d7192d", "#ffffff", "band", 300],
    ["Ocean Wave", "Ombak Samudra", "#0ea5e9", "#0b1f5c", "stripe", 400]
  ];

  // AI opponent kits: [enName, idName, primary, accent, pattern]
  const AI_KITS = [
    ["Keeper", "Kiper", "#f5b800", "#101426", "chevron"],
    ["Sweeper", "Libero", "#d7263d", "#ffffff", "stripe"],
    ["Regista", "Regista", "#6e34d4", "#ffd21f", "sash"],
    ["Striker", "Striker", "#f4f7ff", "#d7263d", "hoop"],
    ["Winger", "Winger", "#ff7426", "#101426", "half"],
    ["Playmaker", "Playmaker", "#18b8e8", "#0b1f5c", "band"]
  ];

  // Tailored athletic football shirt silhouette (smooth curves, tapered torso, curved cuffs)
  const BODY_PATH =
    "M35 21 C41 28 59 28 65 21 " +
    "C72 22 79 26 88 35 C90 37 90 40 88 43 L80 54 C78 56 75 56 73 54 L69 49 " +
    "C69 61 70 72 71 84 C64 87 36 87 29 84 C30 72 31 61 31 49 L27 54 " +
    "C25 56 22 56 20 54 L12 43 C10 40 10 37 12 35 C21 26 28 22 35 21 Z";

  function patternMarkup(pola, accent) {
    switch (pola) {
      case "stripe":
        return `<g fill="${accent}" opacity="0.92">
          <rect x="31" y="20" width="7.5" height="68"/>
          <rect x="46.25" y="20" width="7.5" height="68"/>
          <rect x="61.5" y="20" width="7.5" height="68"/>
        </g>`;
      case "hoop":
        return `<g fill="${accent}" opacity="0.92">
          <rect x="10" y="37" width="80" height="8.5"/>
          <rect x="24" y="54" width="52" height="8.5"/>
          <rect x="24" y="71" width="52" height="8.5"/>
        </g>`;
      case "sash":
        return `<polygon points="26,22 41,22 75,86 60,86" fill="${accent}" opacity="0.94"/>`;
      case "half":
        return `<rect x="50" y="18" width="44" height="72" fill="${accent}" opacity="0.95"/>`;
      case "chevron":
        return `<path d="M26 38 L50 56 L74 38 L74 48.5 L50 66.5 L26 48.5 Z" fill="${accent}" opacity="0.93"/>`;
      case "band":
      default:
        return `<g fill="${accent}">
          <rect x="26" y="42" width="48" height="10" opacity="0.9"/>
          <rect x="26" y="54.5" width="48" height="2.8" opacity="0.7"/>
        </g>`;
    }
  }

  function renderJersey(primary, accent, pola = "band") {
    const id = "j" + (++uidCounter);
    // Contrast crest fill so shield pops cleanly on both dark and light jerseys
    const crestFill = accent;
    const crestStroke = "#0b132b";
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="${id}bg" cx="50%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#1e429f"/>
          <stop offset="100%" stop-color="#071330"/>
        </radialGradient>
        <linearGradient id="${id}sh" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#000" stop-opacity="0.24"/>
          <stop offset="28%" stop-color="#fff" stop-opacity="0.14"/>
          <stop offset="68%" stop-color="#fff" stop-opacity="0.03"/>
          <stop offset="100%" stop-color="#000" stop-opacity="0.28"/>
        </linearGradient>
        <clipPath id="${id}cp"><path d="${BODY_PATH}"/></clipPath>
      </defs>
      <rect width="100" height="100" fill="url(#${id}bg)"/>
      <ellipse cx="50" cy="89" rx="28" ry="5" fill="#000" opacity="0.32"/>
      <!-- Inner neck cavity for realistic collar depth -->
      <path d="M36 21 C42 25 58 25 64 21 C60 31 40 31 36 21 Z" fill="#090f24"/>
      <!-- Clipped jersey body + pattern + subtle athletic fabric sheen -->
      <g clip-path="url(#${id}cp)">
        <rect width="100" height="100" fill="${primary}"/>
        ${patternMarkup(pola, accent)}
        <!-- Sleeve trim cuffs -->
        <path d="M9 39 L22 56 L26 53 L13 35 Z" fill="${accent}"/>
        <path d="M91 39 L78 56 L74 53 L87 35 Z" fill="${accent}"/>
        <!-- Subtle side mesh panels -->
        <path d="M29 49 L33 49 L33 87 L28 87 Z" fill="#000" opacity="0.14"/>
        <path d="M67 49 L71 49 L72 87 L67 87 Z" fill="#000" opacity="0.14"/>
        <!-- Tailored V-neck rib collar (clipped cleanly inside shirt silhouette) -->
        <path d="M34 21 C41 30 47 33.5 50 35.5 C53 33.5 59 30 66 21" fill="none" stroke="${accent}" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Soft 3D athletic fabric lighting -->
        <rect width="100" height="100" fill="url(#${id}sh)"/>
      </g>
      <!-- Clean outer contour -->
      <path d="${BODY_PATH}" fill="none" stroke="#091026" stroke-width="2.2" stroke-linejoin="round"/>
      <!-- Subtle geometric football crest on left chest (zero numbers!) -->
      <path d="M57 37 H65 V43 C65 46.2 61 48.5 61 48.5 C61 48.5 57 46.2 57 43 Z" fill="${crestFill}" stroke="${crestStroke}" stroke-width="1.3"/>
      <circle cx="61" cy="42.2" r="1.7" fill="${primary}"/>
    </svg>`;
  }

  window.FOCJerseys = {
    PLAYER_KITS,
    AI_KITS,
    renderJersey
  };
})();
