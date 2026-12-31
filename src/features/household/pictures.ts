// Every picture is on the same 100 by 76 grid, standing on the line at 69.
const INK = '#1F1A2B';
const WHITE = '#FFFFFF';
const LIT = '#F6BE4B';
const BLUE = '#7FB6E6';
const SKY = '#9CC5EC';
const MINT = '#A5D8CE';
const LILAC = '#BCAEF0';
const PERI = '#C3CEF7';
const CORAL = '#F5A6A0';
const AMBER = '#F3A95C';
const SAND = '#FAD98A';
const RUST = '#C9631E';
const GREY = '#DAD4E6';
const LEAF = '#8CC7A1';

/** An outlined shape. */
const p = (d: string, fill = 'none', width = 3) =>
  `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const o = (x: number, y: number, r: number, fill = 'none') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;
const dot = (x: number, y: number, r = 2.5, fill = INK) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
/** A rectangle with rounded corners. */
const r = (x: number, y: number, w: number, h: number, round: number, fill: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
const arch = (x: number, y: number, w: number, h: number, fill: string) =>
  p(`M${x} ${y}v-${h - w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}Z`, fill);
const wheel = (x: number, y = 60, size = 9) => dot(x, y, size) + dot(x, y, 3.5, WHITE);
const spokes = (x: number, y: number) => o(x, y, 14, WHITE) + dot(x, y, 3);

export const pictures = {
  car:
    p('M7 59V46c0-6 4-9 9-10l11-2 12-14c2-3 5-4 8-4h19c4 0 7 2 9 5l8 13c6 1 10 4 10 10v15Z', BLUE) +
    p('M35 34 45 23c1-1 2-1 3-1h5v12ZM60 22h6c2 0 3 1 4 2l6 10H60Z', WHITE) +
    wheel(28) +
    wheel(73),
  motorbike:
    spokes(20, 55) +
    spokes(80, 55) +
    p('M20 55 34 36h26l20 19M34 36 48 55h14', 'none', 4) +
    p('M36 35c0-7 6-11 13-11h10c4 0 6 3 6 6v5Z', CORAL) +
    p('M18 33c7-2 13-1 18 3l-2 5c-6-3-11-4-16-3Z', INK) +
    r(43, 43, 17, 13, 4, GREY) +
    p('M65 33 72 16h-9M72 16l8 39'),
  scooter:
    wheel(24, 59, 10) +
    wheel(78, 59, 10) +
    p('M10 53c0-11 7-19 17-19h16c3 0 5 2 5 5v11h14l8-32h-9M70 18l8 36', 'none', 3) +
    p('M10 53c0-11 7-19 17-19h16c3 0 5 2 5 5v11h15l8-30c6 8 9 20 9 31h-5a10 10 0 0 0-14 0H38a14 14 0 0 0-28 2Z', MINT) +
    p('M18 28h26c2 0 3 2 2 4l-1 2H22c-3 0-5-3-4-6Z', INK) +
    o(73, 24, 4, LIT),
  cycle:
    o(22, 53, 16, WHITE) +
    o(78, 53, 16, WHITE) +
    p('M22 53 38 28h28L47 53Z', 'none', 4) +
    p('M38 28 47 53M78 53 66 28l-3-10h10M32 20h12M38 28l-2-8', 'none', 4) +
    dot(47, 53, 5, RUST),
  flat:
    p('M24 69V12h52v57Z', SAND) +
    p('M20 12h60') +
    arch(32, 34, 10, 12, LIT) +
    arch(45, 34, 10, 12, WHITE) +
    arch(58, 34, 10, 12, LIT) +
    arch(32, 53, 10, 12, WHITE) +
    arch(58, 53, 10, 12, WHITE) +
    arch(44, 69, 12, 21, RUST),
  house:
    p('M20 69V36h60v33Z', SAND) +
    p('M12 38 50 9l38 29Z', CORAL) +
    arch(28, 58, 13, 16, LIT) +
    arch(59, 58, 13, 16, LIT) +
    arch(44, 69, 12, 23, RUST) +
    o(50, 27, 5, WHITE),
  shop:
    p('M18 69V30h64v39Z', WHITE) +
    r(26, 42, 28, 18, 3, SKY) +
    p('M61 69V43h14v26Z', RUST) +
    p('M14 32 20 11h60l6 21c0 8-12 8-14.400 0-2.400 8-12 8-14.400 0-2.400 8-12 8-14.400 0-2.400 8-12 8-14.400 0-2.400 8-14.400 8-14.400 0Z', CORAL) +
    p('M28.400 32 32 11M42.800 32 44 11M57.200 32 56 11M71.600 32 68 11'),
  land:
    p('M6 69c4-20 20-29 44-29s40 9 44 29Z', LEAF) +
    p('M22 57c14-6 42-6 56 0', 'none', 2) +
    p('M67 45V28') +
    o(67, 21, 12, MINT) +
    p('M33 47V22M33 22h-17v11h17', WHITE),
  fridge:
    p('M31 69V9a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v60Z', PERI) + p('M31 28h38M38 14v7M38 35v13'),
  'washing-machine':
    r(24, 7, 52, 62, 6, WHITE) +
    p('M24 21h52') +
    dot(33, 14) +
    dot(41, 14) +
    o(50, 45, 17, SKY) +
    p('M34 47c6-6 10 4 16 0s10-6 16 0c0 9-7 15-16 15S34 56 34 47Z', BLUE),
  ac:
    r(9, 14, 82, 32, 7, WHITE) +
    p('M9 34h82') +
    dot(80, 24, 3, LEAF) +
    p('M27 54c5 4-3 7 2 12M50 54c5 4-3 7 2 12M73 54c5 4-3 7 2 12', 'none', 3).replaceAll(INK, BLUE),
  purifier:
    p('M30 10a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v44H30Z', WHITE) +
    r(38, 14, 24, 16, 2, SKY) +
    p('M50 38v7h-6') +
    p('M26 69h48V54H26Z', MINT) +
    p('M39 51h10l-1.500 11h-7Z', BLUE),
  geyser:
    p('M43 58v11M57 58v11', 'none', 5) +
    r(28, 5, 44, 53, 18, WHITE) +
    o(50, 38, 9, SAND) +
    p('M50 38l4-4') +
    p('M39 18h22'),
  tv:
    r(10, 9, 80, 49, 5, INK) +
    `<rect x="16" y="15" width="68" height="37" rx="2" fill="${LILAC}"/>` +
    p('M46 26v15l13-7.500Z', WHITE) +
    p('M34 69h32M50 58v11', 'none', 4),
  microwave:
    r(9, 20, 82, 46, 6, WHITE) +
    r(17, 28, 49, 30, 4, SAND) +
    dot(78, 32, 3) +
    dot(78, 42, 3) +
    p('M74 54h8') +
    p('M18 67v2M82 67v2', 'none', 4),
  stove:
    p('M14 52h72v17H14Z', GREY) +
    o(32, 60, 4, WHITE) +
    o(68, 60, 4, WHITE) +
    p('M20 52h24M56 52h24', 'none', 5) +
    p('M32 45c-8-5-4-12 0-18 1 5 8 7 6 13-1 3-3 4-6 5ZM68 45c-8-5-4-12 0-18 1 5 8 7 6 13-1 3-3 4-6 5Z', BLUE),
  fan:
    p('M50 6v16', 'none', 5) +
    p('M50 32C36 20 14 20 8 27c-2 6 22 14 42 5ZM50 32c14-12 36-12 42-5 2 6-22 14-42 5Z', AMBER) +
    p('M50 32c-9 12-9 28-3 34 7 3 14-18 3-34Z', AMBER) +
    o(50, 31, 9, WHITE),
  inverter:
    r(14, 26, 72, 43, 5, PERI) +
    p('M24 26v-9h14v9M62 26v-9h14v9', GREY) +
    p('M27 38h8M67 38h8M71 34v8') +
    p('M54 34 43 51h13L48 64', 'none', 4).replaceAll(INK, RUST),
  mixer:
    p('M34 8h32l-5 34H39Z', SKY) +
    p('M30 8h40', 'none', 5) +
    p('M65 14h9c4 0 4 16-12 18') +
    p('M37 42h26l8 27H29Z', CORAL) +
    o(50, 57, 5, WHITE),
  vacuum:
    p('M26 66 56 14c3-6 12-4 13 2l1 14', 'none', 4) +
    p('M46 63a21 21 0 0 1 42 0v6H46Z', LEAF) +
    dot(76, 67, 6) +
    dot(76, 67, 2.5, WHITE) +
    p('M8 69c0-6 4-9 10-9h16v9Z', INK),
  phone:
    r(33, 4, 34, 65, 7, INK) +
    `<rect x="38" y="10" width="24" height="49" rx="2" fill="${SKY}"/>` +
    dot(50, 64, 2, WHITE),
  laptop:
    p('M22 18a4 4 0 0 1 4-4h48a4 4 0 0 1 4 4v38H22Z', WHITE) +
    r(29, 21, 42, 28, 2, LILAC) +
    p('M10 57h80l-6 12H16Z', GREY),
  tablet:
    r(24, 5, 52, 64, 6, INK) +
    `<rect x="30" y="11" width="40" height="52" rx="2" fill="${MINT}"/>` +
    p('M38 24h24M38 34h24M38 44h14'),
  watch:
    p('M38 22 41 5h18l3 17ZM38 52l3 17h18l3-17Z', RUST) +
    o(50, 37, 19, WHITE) +
    p('M50 26v11l7 5'),
  camera:
    p('M34 24l5-10h22l5 10', GREY) +
    r(12, 24, 76, 45, 7, INK) +
    o(50, 46, 16, WHITE) +
    o(50, 46, 8, SKY) +
    dot(77, 34, 3.5, LIT),
  headphones:
    p('M20 48V40a30 30 0 0 1 60 0v8', 'none', 5) +
    r(13, 42, 17, 27, 7, CORAL) +
    r(70, 42, 17, 27, 7, CORAL),
  speaker:
    r(28, 5, 44, 64, 7, GREY) + o(50, 47, 14, WHITE) + dot(50, 47, 5) + o(50, 20, 7, WHITE),
  router:
    p('M26 48V16M74 48V16', 'none', 4) +
    r(12, 46, 76, 23, 7, WHITE) +
    dot(26, 57, 3, LEAF) +
    dot(38, 57, 3, LEAF) +
    dot(50, 57, 3, LIT) +
    p('M40 32a14 14 0 0 1 20 0M45 38a7 7 0 0 1 10 0'),
  printer:
    p('M30 30V7h40v23', WHITE) +
    r(12, 28, 76, 30, 6, PERI) +
    p('M28 47h44v22H28Z', WHITE) +
    p('M37 56h26') +
    dot(78, 37, 3, LEAF),
  sofa:
    p('M22 44V25c0-6 4-9 9-9h38c5 0 9 3 9 9v19Z', LEAF) +
    p('M50 17v26') +
    p('M10 62V41a7 7 0 0 1 14 0v7h52v-7a7 7 0 0 1 14 0v21Z', LEAF) +
    p('M18 63v6M82 63v6', 'none', 5),
  bed:
    p('M12 69V12M88 69V36', 'none', 5) +
    p('M12 40h64c7 0 12 4 12 11v9H12Z', LILAC) +
    r(17, 27, 24, 14, 6, WHITE),
  jewellery:
    p('M24 8c0 26 10 38 26 42 16-4 26-16 26-42', 'none', 4) +
    dot(29, 28, 4, LIT) +
    dot(71, 28, 4, LIT) +
    p('M50 48 62 57 50 70 38 57Z', LIT) +
    p('M38 57h24', 'none', 2),
};
export type PictureKey = keyof typeof pictures;

/** For anything without its own picture yet, with its first letter on the front. */
export const box = (letter: string) =>
  p('M18 26 50 14l32 12v35L50 73 18 61Z', AMBER) +
  p('M18 26l32 12 32-12M50 38v35') +
  `<text x="34" y="58" transform="skewY(20.500) translate(0 -12.700)" text-anchor="middle" font-size="27" font-weight="700" font-family="BricolageGrotesque_700Bold" fill="${INK}">${letter}</text>`;
