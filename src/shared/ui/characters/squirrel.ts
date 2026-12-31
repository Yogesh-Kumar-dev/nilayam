// Drawn on the same 240 by 260 grid as the others, in parts that move by themselves.
import type { CharacterParts, Pivots } from './types';

/** Quick and busy, with a tail that sways. */
export const squirrel: CharacterParts = {
  braid: `
    <g>
    <path d="M80 236C24 244-6 196 12 150 20 128 6 118 4 98c-2-30 38-46 58-22 24 30 2 62 8 92 4 20 14 30 26 40Z" fill="#A85F2C"/>
    <path d="M66 224C34 224 16 192 28 156 34 136 24 122 24 104" fill="none" stroke="#C9793F" stroke-width="13" stroke-linecap="round"/>
    </g>
  `,
  back: `
    <ellipse cx="82" cy="242" rx="20" ry="8" fill="#A85F2C"/>
    <ellipse cx="126" cy="242" rx="20" ry="8" fill="#A85F2C"/>
    <path d="M62 204c0-44 18-66 43-66s43 22 43 66c0 26-18 38-43 38s-43-12-43-38Z" fill="#C9793F"/>
    <path d="M78 208c0-32 10-48 27-48s27 16 27 48c0 20-10 28-27 28s-27-8-27-28Z" fill="#F8E3C4"/>
    <path d="M66 58C58 26 70 14 78 14c10 0 18 18 18 34ZM144 58c8-32-4-44-12-44-10 0-18 18-18 34Z" fill="#C9793F"/>
    <path d="M73 50c-4-16 0-24 5-24s9 12 10 22ZM137 50c4-16 0-24-5-24s-9 12-10 22Z" fill="#F2B7A0"/>
    <path d="M48 100C48 62 74 42 105 42s57 20 57 58c0 32-26 48-57 48s-57-16-57-48Z" fill="#C9793F"/>
    <path d="M97 43h16l-3 30h-10Z" fill="#A85F2C"/>
    <path d="M57 116c4-20 26-22 48-10 22-12 44-10 48 10 2 20-22 32-48 32s-50-12-48-32Z" fill="#F8E3C4"/>
  `,
  body: ``,
  head: `
    <path d="M98 108h14c0 7-4 10-7 10s-7-3-7-10Z" fill="#1F1A2B"/>
    <circle cx="68" cy="118" r="7" fill="#F2A98C"/>
    <circle cx="142" cy="118" r="7" fill="#F2A98C"/>
  `,
  eyes: `
    <circle cx="82" cy="94" r="7.5" fill="#1F1A2B"/>
    <circle cx="84.2" cy="91.6" r="2.6" fill="#FFFFFF"/>
    <circle cx="128" cy="94" r="7.5" fill="#1F1A2B"/>
    <circle cx="130.2" cy="91.6" r="2.6" fill="#FFFFFF"/>
  `,
  smile: `
    <path d="M105 118v6M95 126c3 4 8 3 10-1 2 4 7 5 10 1" fill="none" stroke="#1F1A2B" stroke-width="3.2" stroke-linecap="round"/>
  `,
  laugh: `
    <path d="M105 118v5" stroke="#1F1A2B" stroke-width="3.2"/>
    <path d="M96 124c3.1 11.7 14.8 11.7 18 0Z" fill="#8E2140" stroke="#1F1A2B" stroke-width="3" stroke-linejoin="round"/>
  `,
  left: `
    <path d="M74 164C62 174 60 184 64 192" fill="none" stroke="#C9793F" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  right: `
    <path d="M136 164C148 174 150 184 146 192" fill="none" stroke="#C9793F" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  knock: `
    <path d="M136 164 164 156 180 122" fill="none" stroke="#C9793F" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="182" cy="113" r="10" fill="#A85F2C"/>
  `,
  cheer: `
    <path d="M136 164 162 148 174 116" fill="none" stroke="#C9793F" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="176" cy="107" r="10" fill="#A85F2C"/>
    <path d="M74 164 48 148 36 116" fill="none" stroke="#C9793F" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="34" cy="107" r="10" fill="#A85F2C"/>
  `,
  tray: `
    <path d="M74 164C60 176 50 176 42 172" fill="none" stroke="#C9793F" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M1 162h68" stroke="#1F1A2B" stroke-width="7" stroke-linecap="round"/>
    <path d="M11 125h24l-3 33h-18Z" fill="#6FB3E0"/>
    <path d="M11 125h24l-.8 9h-22.4Z" fill="#F3F8FC"/>
    <rect x="42" y="147" width="20" height="11" rx="5.5" fill="#FFFFFF"/>
    <path d="M52 147h4.5a5.5 5.5 0 0 1 0 11h-4.5Z" fill="#E0685F"/>
  `,
  glass: `
    <path d="M74 164C60 178 48 178 40 172" fill="none" stroke="#C9793F" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 128h38l-5 46h-28Z" fill="#6FB3E0"/>
    <path d="M14 128h38l-1.4 13h-35.2Z" fill="#F3F8FC"/>
    <circle cx="38" cy="170" r="9" fill="#A85F2C"/>
  `,
  hits: `
    <path d="M204 86 211 75M212 98 224 94M210 111 221 117" fill="none" stroke="#1F1A2B" stroke-width="4.5" stroke-linecap="round"/>
  `,
};
export const squirrelPivots: Pivots = {
  sway: [62, 230],
  eyes: [105, 94],
  arm: [136, 164],
};
