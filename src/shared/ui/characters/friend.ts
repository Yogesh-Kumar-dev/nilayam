// Drawn on the same 240 by 260 grid as the others, in parts that move by themselves.
import type { CharacterParts, Pivots } from './types';

/** The one from next door. */
export const friend: CharacterParts = {
  braid: ``,
  back: `
    <path d="M88 206v32M122 206v32" stroke="#4A6FA5" stroke-width="22" stroke-linecap="butt"/>
    <path d="M72 247c0-14 28-14 30-4v4ZM108 247c0-14 28-14 30-4v4Z" fill="#1F1A2B"/>
  `,
  body: `
    <path d="M80 134c6-10 44-10 50 0l12 74a6 6 0 0 1-6 7H74a6 6 0 0 1-6-7Z" fill="#F6BE4B"/>
    <path d="M105 130v36" stroke="#E3A732" stroke-width="4" stroke-linecap="round"/>
    <circle cx="105" cy="150" r="2.6" fill="#1F1A2B"/>
    <circle cx="105" cy="162" r="2.6" fill="#1F1A2B"/>
    <rect x="94" y="112" width="22" height="24" rx="10" fill="#B27447"/>
    <path d="M56 84C46 20 160 14 156 82c-2 20-10 30-16 34H72C62 110 58 98 56 84Z" fill="#2B2135"/>
    <circle cx="106" cy="24" r="19" fill="#2B2135"/>
    <path d="M94 38h24" stroke="#E0685F" stroke-width="7" stroke-linecap="round"/>
    <circle cx="63" cy="92" r="9" fill="#C98A5B"/>
    <circle cx="149" cy="92" r="9" fill="#C98A5B"/>
    <path d="M64 84c0-16 14-22 30-26 14 10 32 14 50 12 4 6 4 10 4 18 0 26-18 42-42 42S64 114 64 84Z" fill="#C98A5B"/>
  `,
  head: `
    <path d="M82 79q8-5 15-1M119 78q8-4 15 1" fill="none" stroke="#2B2135" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="79" cy="106" r="7" fill="#E58A7B" opacity=".6"/>
    <circle cx="137" cy="106" r="7" fill="#E58A7B" opacity=".6"/>
  `,
  eyes: `
    <circle cx="90" cy="92" r="6.5" fill="#1F1A2B"/>
    <circle cx="92.2" cy="89.6" r="2.2" fill="#FFFFFF"/>
    <circle cx="126" cy="92" r="6.5" fill="#1F1A2B"/>
    <circle cx="128.2" cy="89.6" r="2.2" fill="#FFFFFF"/>
  `,
  smile: `
    <path d="M99 109c3.6 6.8 14.4 6.8 18 0" fill="none" stroke="#1F1A2B" stroke-width="3.6" stroke-linecap="round"/>
  `,
  laugh: `
    <path d="M98 107c3.5 13.0 16.5 13.0 20 0Z" fill="#8E2140" stroke="#1F1A2B" stroke-width="3" stroke-linejoin="round"/>
  `,
  left: `
    <path d="M78 146C66 160 62 174 62 184" fill="none" stroke="#F6BE4B" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="62" cy="194" r="11" fill="#C98A5B"/>
  `,
  right: `
    <path d="M132 146C144 160 148 174 148 184" fill="none" stroke="#F6BE4B" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="148" cy="194" r="11" fill="#C98A5B"/>
  `,
  knock: `
    <path d="M130 146 160 142 174 108" fill="none" stroke="#F6BE4B" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="177" cy="96" r="12.5" fill="#C98A5B"/>
    <path d="M172 89v7M179 88v7" stroke="#B27447" stroke-width="3" stroke-linecap="round"/>
  `,
  cheer: `
    <path d="M130 146 158 130 170 100" fill="none" stroke="#F6BE4B" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="174" cy="88" r="12.5" fill="#C98A5B"/>
    <path d="M78 146 52 130 40 100" fill="none" stroke="#F6BE4B" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="36" cy="88" r="12.5" fill="#C98A5B"/>
  `,
  tray: `
    <path d="M78 146C62 160 52 162 46 160" fill="none" stroke="#F6BE4B" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="42" cy="160" r="11" fill="#C98A5B"/>
    <path d="M1 146h68" stroke="#1F1A2B" stroke-width="7" stroke-linecap="round"/>
    <path d="M11 109h24l-3 33h-18Z" fill="#6FB3E0"/>
    <path d="M11 109h24l-.8 9h-22.4Z" fill="#F3F8FC"/>
    <rect x="42" y="131" width="20" height="11" rx="5.5" fill="#FFFFFF"/>
    <path d="M52 131h4.5a5.5 5.5 0 0 1 0 11h-4.5Z" fill="#E0685F"/>
  `,
  glass: `
    <path d="M78 146C62 162 50 164 44 160" fill="none" stroke="#F6BE4B" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 116h38l-5 46h-28Z" fill="#6FB3E0"/>
    <path d="M14 116h38l-1.4 13h-35.2Z" fill="#F3F8FC"/>
    <circle cx="38" cy="158" r="10" fill="#C98A5B"/>
  `,
  hits: `
    <path d="M200 68 207 57M208 80 220 76M206 93 217 99" fill="none" stroke="#1F1A2B" stroke-width="4.5" stroke-linecap="round"/>
  `,
};
export const friendPivots: Pivots = {
  sway: [105, 96],
  eyes: [108, 92],
  arm: [130, 146],
};
