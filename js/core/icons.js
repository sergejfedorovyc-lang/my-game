/* Значки: цельные плотные силуэты, читаются и в 14 пикселей. Полутон внутри — #0006 и #fff6.
   Запись с «~» в начале — толстая линия вместо заливки (крестик, плюс, стрелки). */
export const ICONS = {
 capsule:'<ellipse cx="12" cy="16.2" rx="5.6" ry="4.9"/><ellipse cx="4.6" cy="11.2" rx="2.3" ry="3" transform="rotate(-24 4.6 11.2)"/><ellipse cx="19.4" cy="11.2" rx="2.3" ry="3" transform="rotate(24 19.4 11.2)"/><ellipse cx="9" cy="5.8" rx="2.4" ry="3.3"/><ellipse cx="15" cy="5.8" rx="2.4" ry="3.3"/>',
 dna:'~<path d="M6.5 2.5c0 8.5 11 10.5 11 19M17.5 2.5c0 8.5-11 10.5-11 19" stroke-width="3"/><path d="M8.6 6h6.8M8.6 18h6.8" stroke-width="2.2"/>',
 market:'<path d="M4.4 8h15.2l1.3 11.6A2.2 2.2 0 0 1 18.7 22H5.3a2.2 2.2 0 0 1-2.2-2.4z"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.500" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M8.500 13.500a3.500 3.500 0 0 0 7 0" fill="none" stroke="#0007" stroke-width="2.2" stroke-linecap="round"/>',
 trophy:'<path d="M7 2h10v2h4v4.200A5 5 0 0 1 16.200 13a5.200 5.200 0 0 1-2.700 2.200V18H16a1.500 1.500 0 0 1 1.500 1.500V22h-11v-2.500A1.500 1.500 0 0 1 8 18h2.500v-2.800A5.200 5.200 0 0 1 7.800 13 5 5 0 0 1 3 8.200V4h4zm-2 4v2.200c0 1 .7 2 2 2.500V6zm14 0h-2v4.700c1.300-.5 2-1.500 2-2.500z" fill-rule="evenodd"/>',
 user:'<circle cx="12" cy="7.600" r="5"/><path d="M2.800 22c.3-5 4-7.700 9.200-7.700s8.900 2.700 9.200 7.700z"/>',
 gold:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="7" fill="#0003"/><path d="M12 6.800c1.300 0 2.200 1 2.200 2.300 0 .8-.3 1.400-.8 1.800 1.300.5 2.200 1.700 2.200 3.200 0 2-1.600 3.300-3.600 3.300s-3.600-1.300-3.600-3.300c0-1.500.9-2.700 2.200-3.200-.5-.4-.8-1-.8-1.800 0-1.300.9-2.300 2.200-2.300z" fill="#fff7"/>',
 gem:'<path d="M6.300 3h11.400L22.500 9.300 12 22 1.500 9.300z"/><path d="M1.500 9.300h21L12 22z" fill="#0003"/><path d="M8 9.300 12 3l4 6.300L12 22z" fill="#fff6"/>',
 energy:'<path d="M14.500 1 3.500 13.800h6.700L8.500 23 20.500 9.500h-7.300z"/>',
 calendar:'<path d="M3 11h18v9.500a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 20.500z"/><rect x="2" y="7" width="20" height="4.600" rx="1.200"/><path d="M12 7C8 7 5.800 5.700 5.800 4S8.600 1.300 10 2.800 12 7 12 7s.6-2.700 2-4.200S18.200 2.300 18.200 4 16 7 12 7z"/><path d="M10.500 7h3v15h-3z" fill="#0005"/>',
 lock:'<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7.500 11V7.500a4.500 4.500 0 0 1 9 0V11" fill="none" stroke="currentColor" stroke-width="2.600"/><circle cx="12" cy="16" r="1.900" fill="#0008"/>',
 plus:'~<path d="M12 5v14M5 12h14" stroke-width="3.400"/>',
 sword:'<path d="M3 2c5 3.500 8.500 9 8 19.500C5.500 17 3 9.500 3 2zM10.500 2c4.500 3.500 7 8.500 6 18-4.500-4.500-6.500-11-6-18zM17.500 3c3 3 4.500 7.500 3.300 14.500-3-4-4-9-3.300-14.500z"/>',
 pause:'<rect x="5" y="4" width="5" height="16" rx="1.500"/><rect x="14" y="4" width="5" height="16" rx="1.500"/>',
 bolt:'<path d="M14.500 1 3.500 13.800h6.700L8.500 23 20.500 9.500h-7.300z"/>',
 shield:'<path d="M12 1.500 3 5v6.500c0 5.500 4.500 9 9 11 4.500-2 9-5.500 9-11V5z"/><path d="M12 1.500V22.500c4.500-2 9-5.500 9-11V5z" fill="#0003"/>',
 claw:'<path d="M3 2c5 3.500 8.500 9 8 19.500C5.500 17 3 9.500 3 2zM10.500 2c4.500 3.500 7 8.500 6 18-4.500-4.500-6.500-11-6-18zM17.500 3c3 3 4.500 7.500 3.300 14.500-3-4-4-9-3.300-14.500z"/>',
 close:'~<path d="M6 6l12 12M18 6 6 18" stroke-width="3.200"/>',
 copy:'<path d="M9 7h9.500A2.500 2.500 0 0 1 21 9.500v10a2.500 2.500 0 0 1-2.500 2.500H9.500A2.500 2.500 0 0 1 7 19.500V9a2 2 0 0 1 2-2z"/><path d="M16 5V4.500A2.500 2.500 0 0 0 13.500 2h-8A2.500 2.500 0 0 0 3 4.500V14a2.500 2.500 0 0 0 2 2.400" fill="none" stroke="currentColor" stroke-width="2"/>',
 heart:'<path d="M12 21.500C-4 11.500 4.500-1 12 5.500c7.500-6.500 16 6 0 16z"/>',
 arrow:'~<path d="M5 12h13M13 6.500l5.500 5.500-5.500 5.500" stroke-width="2.800"/>',
 left:'~<path d="M15 5l-7 7 7 7" stroke-width="3.200"/>',right:'~<path d="M9 5l7 7-7 7" stroke-width="3.200"/>',
 check:'~<path d="M4.500 12.500l5 5L19.500 7" stroke-width="3.600"/>',
 eye:'<path d="M12 4.500c5 0 9 3.500 10.500 7.500-1.500 4-5.500 7.500-10.500 7.500S3 16 1.500 12C3 8 7 4.500 12 4.500z"/><circle cx="12" cy="12" r="4" fill="#0009"/>',
 flask:'<path d="M8 1.500h8v2.600h-1V9l6 9.500c1 1.700 0 4-2.200 4H5.200C3 22.500 2 20.200 3 18.500L9 9V4.100H8z"/><path d="M6.500 15h11l2.200 3.700c.5.900 0 1.800-1 1.800H5.300c-1 0-1.500-.9-1-1.800z" fill="#0004"/>',
 sound:'<path d="M2 9h4.500L12 4v16l-5.500-5H2z"/><path d="M15.500 8.500q3 3.500 0 7M18.500 5.500q5.500 6.500 0 13" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
 back:'~<path d="M19 12H6M11 6.500 5.500 12l5.500 5.500" stroke-width="2.800"/>',
 chest:'<path d="M9 5.500V4a3 3 0 0 1 6 0v1.500" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M12 4.500c-4.200 0-7 2.800-7 7V20a2.500 2.500 0 0 0 2.500 2.500h9A2.500 2.500 0 0 0 19 20v-8.500c0-4.200-2.800-7-7-7z"/><path d="M4 12.500c-1.600.3-2.500 1.300-2.500 3V19c0 1 .7 1.700 1.700 1.700H4zM20 12.500c1.600.3 2.500 1.300 2.500 3V19c0 1-.7 1.700-1.700 1.700H20z"/><path d="M8 14.500h8V19H8z" fill="#0004"/><path d="M8.500 9h7" stroke="#0004" stroke-width="2" stroke-linecap="round"/>',
 music:'<path d="M8 5.500 21 2.500v13.700a3.600 3.600 0 1 1-3-3.500V7.600L11 9.200v10a3.600 3.600 0 1 1-3-3.500z"/>',
 star:'<path d="M12 1.500l3.200 6.700 7.300.9-5.400 5 1.500 7.200L12 17.700l-6.600 3.600 1.500-7.200-5.400-5 7.300-.9z"/>',
 target:'<path d="M12 1.500A10.500 10.500 0 1 0 22.500 12 10.500 10.500 0 0 0 12 1.500zm0 3.500a7 7 0 1 1-7 7 7 7 0 0 1 7-7z" fill-rule="evenodd"/><circle cx="12" cy="12" r="3.600"/>',
 home:'<path d="M12 2 1.800 10.800l1.800 2L5 11.600V21h5v-6h4v6h5v-9.400l1.400 1.200 1.800-2z"/>',
 play:'<path d="M6 3.500v17a1 1 0 0 0 1.500.9l13.500-8.500a1 1 0 0 0 0-1.800L7.500 2.600A1 1 0 0 0 6 3.500z"/>',
 swap:'~<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" stroke-width="2.600"/>'
};
export function icon(name,size=18,color='currentColor'){
 const d=ICONS[name]||ICONS.dna,line=d[0]==='~';
 return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="color:${color}" ${line?'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"':'fill="currentColor"'} aria-hidden="true">${line?d.slice(1):d}</svg>`;
}
