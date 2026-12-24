export const ICONS = {
 capsule:'<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M6 12h12M9 6h6M9 18h6"/>',
 dna:'<path d="M6 2c0 8 12 12 12 20M18 2C18 10 6 14 6 22M7 5h10M8 19h8M9 9h6M9 15h6"/>',
 market:'<path d="M3 9l2-6h14l2 6M4 10v11h16V10M9 21v-7h6v7M3 9c0 4 6 4 6 0 0 4 6 4 6 0 0 4 6 4 6 0"/>',
 trophy:'<path d="M7 3h10v7a5 5 0 01-10 0V3ZM7 5H3v3a5 5 0 005 5M17 5h4v3a5 5 0 01-5 5M12 15v5M7 21h10"/>',
 user:'<circle cx="12" cy="7" r="4"/><path d="M4 22v-3a8 6 0 0116 0v3"/>',
 gold:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><path d="M14 9h-3l-2 3 2 3h3v-3h-2"/>',
 gem:'<path d="M3 9l5-6h8l5 6-9 12L3 9ZM3 9h18M8 3l4 18 4-18"/>',
 energy:'<path d="M14 2L4 14h7l-1 8 10-13h-7l1-7Z"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 10h18M7 14h3M14 14h3M7 17h3"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3M12 14v3"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 sword:'<path d="M4 4l4 1 13 13-3 3L5 8 4 4ZM15 21l6-6M20 4l-4 1-3 3M4 20l6-6M3 15l6 6"/>',
 pause:'<path d="M8 4v16M16 4v16"/>',
 bolt:'<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8Z"/>',
 shield:'<path d="M12 2L3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6l-9-4ZM12 6v12"/>',
 claw:'<path d="M3 21C9 14 8 7 8 3c4 6 1 13-5 18ZM9 22c6-7 6-14 6-20 4 9 1 15-6 20ZM16 21c5-6 5-11 5-15 3 6 0 12-5 15Z"/>',
 close:'<path d="M5 5l14 14M19 5L5 19"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
 heart:'<path d="M12 21C-7 9 5-3 12 6c7-9 19 3 0 15Z"/>',
 arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
 check:'<path d="M4 12l5 5L20 6"/>',
 eye:'<path d="M2 12Q12-3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 flask:'<path d="M8 3h8M10 3v7L3 20q0 2 3 2h12q3 0 3-2l-7-10V3M6 16h12"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 back:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
 chest:'<path d="M3 10h18v9a2 2 0 01-2 2H5a2 2 0 01-2-2v-9ZM3 10a4 4 0 014-4h10a4 4 0 014 4M3 13h18M11 13v4h2v-4M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2"/>',
 music:'<path d="M9 18V6l10-2v12M9 18a3 3 0 11-3-3 3 3 0 013 3ZM19 16a3 3 0 11-3-3 3 3 0 013 3Z"/>',
 star:'<path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 21.6l1.4-6.8L2.2 9.1l6.9-.8L12 2Z"/>'
};
export function icon(name,size=18,color='currentColor'){
 return `<svg width="${size}" height="${size}" viewBox="0 0 24 24"
 fill="none" stroke="${color}" stroke-width="1.8"
 stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
 ${ICONS[name]||ICONS.dna}</svg>`;
}
