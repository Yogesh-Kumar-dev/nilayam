// Drawn on the same 240 by 260 grid as the others, in parts that move by themselves.
import type { CharacterParts, Pivots } from './types';

/** Made up, and always pleased to see you. */
export const fluffy: CharacterParts = {
  braid: ``,
  back: `
    <path d="M84 212v28M128 212v28" fill="none" stroke="#48968C" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="80" cy="244" rx="17" ry="8" fill="#48968C"/>
    <ellipse cx="132" cy="244" rx="17" ry="8" fill="#48968C"/>
  `,
  body: `
    <path d="M92 82C88 62 80 56 72 56M118 82c4-20 12-26 20-26" fill="none" stroke="#48968C" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="70" cy="55" r="9" fill="#F6BE4B"/>
    <circle cx="140" cy="55" r="9" fill="#F6BE4B"/>
    <path d="M105.1 80.0A17 17 0 0 1 132.6 85.3A17 17 0 0 1 156.0 100.5A17 17 0 0 1 171.5 123.3A17 17 0 0 1 177.0 150.1A17 17 0 0 1 171.5 176.8A17 17 0 0 1 155.9 199.5A17 17 0 0 1 132.5 214.7A17 17 0 0 1 104.9 220.0A17 17 0 0 1 77.4 214.7A17 17 0 0 1 54.0 199.5A17 17 0 0 1 38.5 176.7A17 17 0 0 1 33.0 149.9A17 17 0 0 1 38.5 123.2A17 17 0 0 1 54.1 100.5A17 17 0 0 1 77.5 85.3A17 17 0 0 1 105.1 80.0Z" fill="#5FB3A8"/>
    <ellipse cx="105" cy="148" rx="50" ry="44" fill="#F4EFE3"/>
  `,
  head: `
    <circle cx="70" cy="158" r="8" fill="#F2B7A0"/>
    <circle cx="140" cy="158" r="8" fill="#F2B7A0"/>
  `,
  eyes: `
    <circle cx="86" cy="140" r="8.5" fill="#1F1A2B"/>
    <circle cx="88.2" cy="137.6" r="2.9" fill="#FFFFFF"/>
    <circle cx="124" cy="140" r="8.5" fill="#1F1A2B"/>
    <circle cx="126.2" cy="137.6" r="2.9" fill="#FFFFFF"/>
  `,
  smile: `
    <path d="M95 158c4.0 7.5 16.0 7.5 20 0" fill="none" stroke="#1F1A2B" stroke-width="3.6" stroke-linecap="round"/>
  `,
  laugh: `
    <path d="M94 157c3.8 14.3 18.1 14.3 22 0Z" fill="#8E2140" stroke="#1F1A2B" stroke-width="3" stroke-linejoin="round"/>
  `,
  left: `
    <path d="M42 168C28 178 26 190 30 200" fill="none" stroke="#48968C" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  right: `
    <path d="M168 168C182 178 184 190 180 200" fill="none" stroke="#48968C" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  knock: `
    <path d="M172 164 188 146 192 112" fill="none" stroke="#48968C" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="191" cy="104" r="10" fill="#5FB3A8"/>
  `,
  cheer: `
    <path d="M170 160 190 140 196 108" fill="none" stroke="#48968C" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="196" cy="100" r="10" fill="#5FB3A8"/>
    <path d="M40 160 20 140 14 108" fill="none" stroke="#48968C" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="14" cy="100" r="10" fill="#5FB3A8"/>
  `,
  tray: `
    <path d="M46 170C38 184 34 182 34 174" fill="none" stroke="#48968C" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M1 166h68" stroke="#1F1A2B" stroke-width="7" stroke-linecap="round"/>
    <path d="M11 129h24l-3 33h-18Z" fill="#6FB3E0"/>
    <path d="M11 129h24l-.8 9h-22.4Z" fill="#F3F8FC"/>
    <rect x="42" y="151" width="20" height="11" rx="5.5" fill="#FFFFFF"/>
    <path d="M52 151h4.5a5.5 5.5 0 0 1 0 11h-4.5Z" fill="#E0685F"/>
  `,
  glass: `
    <path d="M46 170C38 184 30 182 28 176" fill="none" stroke="#48968C" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M10 136h38l-5 46h-28Z" fill="#6FB3E0"/>
    <path d="M10 136h38l-1.4 13h-35.2Z" fill="#F3F8FC"/>
    <circle cx="32" cy="178" r="9" fill="#5FB3A8"/>
  `,
  hits: `
    <path d="M210 78 217 67M218 90 230 86M216 103 227 109" fill="none" stroke="#1F1A2B" stroke-width="4.5" stroke-linecap="round"/>
  `,
};
export const fluffyPivots: Pivots = {
  sway: [105, 150],
  eyes: [105, 140],
  arm: [164, 160],
};
