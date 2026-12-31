// Drawn on the same 240 by 260 grid as the others, in parts that move by themselves.
import type { CharacterParts, Pivots } from './types';

/** It knocks with its trunk. */
export const elephant: CharacterParts = {
  braid: ``,
  back: `
    <path d="M62 210C34 218 26 204 24 196" fill="none" stroke="#7A76A0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="66" y="206" width="32" height="42" rx="13" fill="#7A76A0"/>
    <rect x="112" y="206" width="32" height="42" rx="13" fill="#7A76A0"/>
    <path d="M72 243h20M118 243h20" stroke="#E9E5F4" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="105" cy="184" rx="50" ry="48" fill="#8E8AB0"/>
    <ellipse cx="105" cy="194" rx="32" ry="32" fill="#A9A5C8"/>
    <g>
    <path d="M70 62C40 36 6 58 10 98s38 56 58 34Z" fill="#7A76A0"/>
    <path d="M64 74C44 58 22 72 24 99s26 38 40 24Z" fill="#F2B7C4"/>
    </g>
    <g>
    <path d="M140 62c26-24 56-8 54 30s-34 54-54 38Z" fill="#7A76A0"/>
    <path d="M146 76c16-14 36-4 34 21s-22 34-34 24Z" fill="#F2B7C4"/>
    </g>
    <path d="M96 42c2-14 6-18 10-20M106 40c4-10 10-12 14-12" fill="none" stroke="#7A76A0" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="105" cy="96" rx="54" ry="56" fill="#8E8AB0"/>
  `,
  body: ``,
  head: `
    <circle cx="72" cy="110" r="8" fill="#F2B7C4" opacity=".9"/>
    <circle cx="142" cy="110" r="8" fill="#F2B7C4" opacity=".9"/>
  `,
  eyes: `
    <circle cx="84" cy="90" r="7" fill="#1F1A2B"/>
    <circle cx="86.2" cy="87.6" r="2.4" fill="#FFFFFF"/>
    <circle cx="130" cy="90" r="7" fill="#1F1A2B"/>
    <circle cx="132.2" cy="87.6" r="2.4" fill="#FFFFFF"/>
  `,
  smile: `
    <path d="M73 128c2.8 5.2 11.2 5.2 14 0" fill="none" stroke="#1F1A2B" stroke-width="3.6" stroke-linecap="round"/>
  `,
  laugh: `
    <path d="M72 127c2.8 10.4 13.2 10.4 16 0Z" fill="#8E2140" stroke="#1F1A2B" stroke-width="3" stroke-linejoin="round"/>
  `,
  left: `
    <path d="M66 176C52 188 48 200 50 208" fill="none" stroke="#7A76A0" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  right: `
    <path d="M106 110C106 142 110 164 128 178" fill="none" stroke="#9A96BD" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M96 130l20-2M98 146l19-4M103 161l17-7M112 174l14-11" fill="none" stroke="#7A76A0" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  knock: `
    <path d="M106 110C106 152 160 170 188 134 197 122 197 108 195 98" fill="none" stroke="#9A96BD" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M96 128l19-4M104 144l15-11M119 155l9-15M137 160l2-17M156 157l-5-16M174 148l-11-13" fill="none" stroke="#7A76A0" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  cheer: `
    <path d="M66 178C46 170 34 154 32 134" fill="none" stroke="#7A76A0" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M106 110C106 152 160 160 176 120 184 98 178 78 168 66" fill="none" stroke="#9A96BD" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M96 128l19-4M104 144l15-11M120 152l8-15M138 154l0-17M154 146l-8-15M166 128l-14-8" fill="none" stroke="#7A76A0" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  tray: `
    <path d="M68 176C56 192 46 194 40 188" fill="none" stroke="#7A76A0" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M2 178h68" stroke="#1F1A2B" stroke-width="7" stroke-linecap="round"/>
    <path d="M12 141h24l-3 33h-18Z" fill="#6FB3E0"/>
    <path d="M12 141h24l-.8 9h-22.4Z" fill="#F3F8FC"/>
    <rect x="43" y="163" width="20" height="11" rx="5.5" fill="#FFFFFF"/>
    <path d="M53 163h4.5a5.5 5.5 0 0 1 0 11h-4.5Z" fill="#E0685F"/>
  `,
  glass: `
    <path d="M68 176C54 192 44 192 38 186" fill="none" stroke="#7A76A0" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 144h38l-5 46h-28Z" fill="#6FB3E0"/>
    <path d="M14 144h38l-1.4 13h-35.2Z" fill="#F3F8FC"/>
    <path d="M22 186c8 7 20 7 26 0" fill="none" stroke="#7A76A0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  hits: `
    <path d="M206 70 213 59M214 82 226 78M212 95 223 101" fill="none" stroke="#1F1A2B" stroke-width="4.5" stroke-linecap="round"/>
  `,
};
export const elephantPivots: Pivots = {
  sway: [105, 96],
  eyes: [107, 90],
  arm: [106, 112],
};
