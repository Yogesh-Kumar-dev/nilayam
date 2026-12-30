// Drawn on a 240 by 260 grid, standing at y 248. Each part is its own picture, so it
// can move by itself. `Character` puts them together.
import type { CharacterParts } from './types';

export type Dress = Record<'skirt' | 'fold' | 'blouse' | 'blouseShade' | 'voni' | 'border', string>;

export const GREEN_AND_GOLD: Dress = {
  skirt: '#1F8A70',
  fold: '#17705A',
  blouse: '#9B2D5A',
  blouseShade: '#7E2247',
  voni: '#F6BE4B',
  border: '#C2386B',
};

/** The neighbour, in a half saree with jasmine in her hair. */
export const neighbour = (d: Dress): CharacterParts => ({
  braid: `
    <g>
    <ellipse cx="66" cy="118" rx="12" ry="10" fill="#261A2B"/>
    <ellipse cx="61" cy="132" rx="12" ry="10" fill="#261A2B"/>
    <ellipse cx="57" cy="146" rx="11.5" ry="10" fill="#261A2B"/>
    <ellipse cx="54" cy="160" rx="11" ry="10" fill="#261A2B"/>
    <ellipse cx="52" cy="174" rx="10" ry="10" fill="#261A2B"/>
    <ellipse cx="51" cy="187" rx="9" ry="10" fill="#261A2B"/>
    <path d="M51 196c-7 10-7 18-3 24 6-4 10-14 7-24Z" fill="#261A2B"/>
    <circle cx="51" cy="197" r="5" fill="${d.border}"/>
    </g>
  `,
  back: `
    <path d="M84 130C66 150 60 186 64 218l20 4C80 190 88 160 98 142Z" fill="${d.voni}"/>
    <path d="M64 212l20 4 .6 7-20-4Z" fill="${d.border}"/>
    <path d="M92 240c0 9-16 9-18 3M118 240c0 9 16 9 18 3" fill="#C98A5B" stroke="#C98A5B" stroke-width="9" stroke-linecap="round"/>
    <path d="M80 164C74 190 56 214 48 236c30 9 84 9 114 0-8-22-26-46-32-72Z" fill="${d.skirt}"/>
    <path d="M91 174C86 196 78 214 72 232M105 176v60M119 174c5 22 13 40 19 58" fill="none" stroke="${d.fold}" stroke-width="4" stroke-linecap="round"/>
    <path d="M51 227c30 9 78 9 108 0l4 10c-32 10-84 10-116 0Z" fill="#F6BE4B"/>
    <path d="M52 229c30 9 76 9 106 0" fill="none" stroke="${d.border}" stroke-width="3"/>
    <circle cx="81" cy="198" r="2.6" fill="#F6BE4B"/>
    <circle cx="97" cy="204" r="2.6" fill="#F6BE4B"/>
    <circle cx="113" cy="204" r="2.6" fill="#F6BE4B"/>
    <circle cx="129" cy="198" r="2.6" fill="#F6BE4B"/>
    <circle cx="66" cy="216" r="2.6" fill="#F6BE4B"/>
    <circle cx="88" cy="220" r="2.6" fill="#F6BE4B"/>
    <circle cx="122" cy="220" r="2.6" fill="#F6BE4B"/>
    <circle cx="144" cy="216" r="2.6" fill="#F6BE4B"/>
  `,
  body: `
    <path d="M79 134c8-9 44-9 52 0l2 34H77Z" fill="${d.blouse}"/>
    <path d="M93 126c2 12 22 12 24 0Z" fill="#C98A5B"/>
    <path d="M78 128 90 124c8 16 26 26 43 28l1 20c-26-2-48-18-56-44Z" fill="${d.voni}"/>
    <path d="M78 130c8 26 30 41 56 42" fill="none" stroke="${d.border}" stroke-width="3.5"/>
    <path d="M77 163c18 6 38 6 56 0l1 9c-18 6-40 6-58 0Z" fill="#F6BE4B"/>
    <circle cx="105" cy="171" r="4" fill="${d.border}"/>
    <rect x="96" y="112" width="18" height="20" rx="9" fill="#B27447"/>
    <path d="M89 125c6 14 26 14 32 0" fill="none" stroke="#F6BE4B" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="105" cy="138" r="4" fill="${d.border}" stroke="#F6BE4B" stroke-width="2"/>
  `,
  left: `
    <path d="M80 142 66 166 72 190" fill="none" stroke="#C98A5B" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M80 142 70.7 158.0" fill="none" stroke="${d.blouse}" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="72" cy="190" r="10.5" fill="#C98A5B"/>
    <path d="M77.2 175.9 60.7 180.0" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
    <path d="M78.4 180.7 62.0 184.9" stroke="${d.border}" stroke-width="4" stroke-linecap="round"/>
    <path d="M79.7 185.6 63.2 189.7" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
  `,
  right: `
    <path d="M130 142 146 166 140 190" fill="none" stroke="#C98A5B" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M130 142 140.7 158.0" fill="none" stroke="${d.blouse}" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="140" cy="190" r="10.5" fill="#C98A5B"/>
    <path d="M151.3 180.0 134.8 175.9" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
    <path d="M150.0 184.9 133.6 180.7" stroke="${d.border}" stroke-width="4" stroke-linecap="round"/>
    <path d="M148.8 189.7 132.3 185.6" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
  `,
  head: `
    <path d="M56 84C52 34 80 22 105 22s53 12 49 62c-1 16-8 27-17 33H73C64 111 57 100 56 84Z" fill="#261A2B"/>
    <circle cx="63" cy="90" r="8" fill="#C98A5B"/>
    <circle cx="147" cy="90" r="8" fill="#C98A5B"/>
    <path d="M64 84c0-22 14-34 41-46 27 12 41 24 41 46 0 25-18 40-41 40S64 109 64 84Z" fill="#C98A5B"/>
    <path d="M105 33C78 38 62 56 62 88 76 80 98 62 105 42c7 20 29 38 43 46 0-32-16-50-43-55Z" fill="#261A2B"/>
    <path d="M105 34v16" stroke="#F6BE4B" stroke-width="2.6"/>
    <circle cx="105" cy="54" r="4.6" fill="#F6BE4B"/>
    <circle cx="105" cy="54" r="2" fill="${d.border}"/>
    <circle cx="105" cy="73" r="3.6" fill="#B3243F"/>
    <circle cx="58" cy="68" r="5.2" fill="#FFFFFF"/>
    <circle cx="58" cy="68" r="1.5" fill="#F2D27A"/>
    <circle cx="60" cy="58" r="5.2" fill="#FFFFFF"/>
    <circle cx="60" cy="58" r="1.5" fill="#F2D27A"/>
    <circle cx="65" cy="48" r="5.2" fill="#FFFFFF"/>
    <circle cx="65" cy="48" r="1.5" fill="#F2D27A"/>
    <circle cx="72" cy="40" r="5.2" fill="#FFFFFF"/>
    <circle cx="72" cy="40" r="1.5" fill="#F2D27A"/>
    <circle cx="152" cy="68" r="5.2" fill="#FFFFFF"/>
    <circle cx="152" cy="68" r="1.5" fill="#F2D27A"/>
    <circle cx="150" cy="58" r="5.2" fill="#FFFFFF"/>
    <circle cx="150" cy="58" r="1.5" fill="#F2D27A"/>
    <circle cx="145" cy="48" r="5.2" fill="#FFFFFF"/>
    <circle cx="145" cy="48" r="1.5" fill="#F2D27A"/>
    <circle cx="138" cy="40" r="5.2" fill="#FFFFFF"/>
    <circle cx="138" cy="40" r="1.5" fill="#F2D27A"/>
    <circle cx="62" cy="100" r="3.4" fill="#F6BE4B"/>
    <path d="M56 112c0-9 12-9 12 0Z" fill="#F6BE4B"/>
    <circle cx="62" cy="114.5" r="2" fill="${d.border}"/>
    <circle cx="148" cy="100" r="3.4" fill="#F6BE4B"/>
    <path d="M142 112c0-9 12-9 12 0Z" fill="#F6BE4B"/>
    <circle cx="148" cy="114.5" r="2" fill="${d.border}"/>
    <path d="M81.5 88l-5 -4" stroke="#261A2B" stroke-width="3" stroke-linecap="round"/>
    <path d="M128.5 88l5 -4" stroke="#261A2B" stroke-width="3" stroke-linecap="round"/>
    <path d="M80 78q8-5 15-1M115 77q8-4 15 1" fill="none" stroke="#261A2B" stroke-width="3" stroke-linecap="round"/>
    <circle cx="77" cy="104" r="6.5" fill="#E58A7B" opacity=".6"/>
    <circle cx="133" cy="104" r="6.5" fill="#E58A7B" opacity=".6"/>
    <path d="M105 94c2 3 2 5-1 6" fill="none" stroke="#B27447" stroke-width="2.6" stroke-linecap="round"/>
  `,
  eyes: `
    <g>
    <circle cx="88" cy="90" r="6.4" fill="#1F1A2B"/>
    <circle cx="90.2" cy="87.6" r="2.2" fill="#FFFFFF"/>
    <circle cx="122" cy="90" r="6.4" fill="#1F1A2B"/>
    <circle cx="124.2" cy="87.6" r="2.2" fill="#FFFFFF"/>
    </g>
  `,
  smile: `
    <path d="M97 107c4 7 12 7 16 0" fill="none" stroke="#A32A48" stroke-width="4" stroke-linecap="round"/>
  `,
  laugh: `
    <path d="M96 107c3 11 15 11 18 0Z" fill="#8E2140" stroke="#8E2140" stroke-width="3" stroke-linejoin="round"/>
    <path d="M98 108h14" stroke="#FFFFFF" stroke-width="3"/>
  `,
  knock: `
    <path d="M130 144 160 142 178 108" fill="none" stroke="#C98A5B" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M130 144 150.0 142.7" fill="none" stroke="${d.blouse}" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="178" cy="108" r="10.5" fill="#C98A5B"/>
    <path d="M162.7 118.6 177.8 126.6" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
    <path d="M165.1 114.2 180.1 122.2" stroke="${d.border}" stroke-width="4" stroke-linecap="round"/>
    <path d="M167.4 109.8 182.5 117.8" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
  `,
  cheer: `
    <path d="M130 142 160 126 172 92" fill="none" stroke="#C98A5B" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M130 142 150.0 131.3" fill="none" stroke="${d.blouse}" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="172" cy="92" r="10.5" fill="#C98A5B"/>
    <path d="M158.7 104.1 174.8 109.7" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
    <path d="M160.4 99.4 176.4 105.0" stroke="${d.border}" stroke-width="4" stroke-linecap="round"/>
    <path d="M162.0 94.7 178.1 100.3" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
    <path d="M80 142 50 126 38 92" fill="none" stroke="#C98A5B" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M80 142 60.0 131.3" fill="none" stroke="${d.blouse}" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="38" cy="92" r="10.5" fill="#C98A5B"/>
    <path d="M35.2 109.7 51.3 104.1" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
    <path d="M33.6 105.0 49.6 99.4" stroke="${d.border}" stroke-width="4" stroke-linecap="round"/>
    <path d="M31.9 100.3 48.0 94.7" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
  `,
  tray: `
    <path d="M80 142 64 162 46 154" fill="none" stroke="#C98A5B" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M80 142 69.3 155.3" fill="none" stroke="${d.blouse}" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="46" cy="154" r="10.5" fill="#C98A5B"/>
    <path d="M52.5 166.2 59.4 150.7" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
    <path d="M47.9 164.2 54.9 148.6" stroke="${d.border}" stroke-width="4" stroke-linecap="round"/>
    <path d="M43.4 162.1 50.3 146.6" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
    <path d="M-1 145h68" stroke="#1F1A2B" stroke-width="7" stroke-linecap="round"/>
    <path d="M9 108h24l-3 33h-18Z" fill="#6FB3E0"/>
    <path d="M9 108h24l-.8 9h-22.4Z" fill="#F3F8FC"/>
    <rect x="40" y="130" width="20" height="11" rx="5.5" fill="#FFFFFF"/>
    <path d="M50 130h4.5a5.5 5.5 0 0 1 0 11h-4.5Z" fill="#E0685F"/>
  `,
  glass: `
    <path d="M80 142 56 162 30 150" fill="none" stroke="#C98A5B" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M80 142 64.0 155.3" fill="none" stroke="${d.blouse}" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="30" cy="150" r="10.5" fill="#C98A5B"/>
    <path d="M38.8 163.4 45.9 148.0" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
    <path d="M34.2 161.3 41.4 145.9" stroke="${d.border}" stroke-width="4" stroke-linecap="round"/>
    <path d="M29.7 159.2 36.8 143.8" stroke="#F6BE4B" stroke-width="4" stroke-linecap="round"/>
    <path d="M10 104h38l-5 46h-28Z" fill="#6FB3E0"/>
    <path d="M10 104h38l-1.4 13h-35.2Z" fill="#F3F8FC"/>
    <path d="M20 146c6 7 18 7 23 0" fill="none" stroke="#C98A5B" stroke-width="8" stroke-linecap="round"/>
  `,
  hits: `
    <g stroke="#1F1A2B" stroke-width="4.5" stroke-linecap="round">
    <path d="M200 80 207 69M208 92 220 88M206 105 217 111"/>
    </g>
  `,
});
