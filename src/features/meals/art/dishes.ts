import {
  bowl,
  circle,
  circles,
  disc,
  heap,
  leaves,
  pieces,
  roll,
  scatter,
  SIX,
  THREE,
  type Layer,
} from './shapes';

const chilli: Layer = [scatter(5, 80, 96, 40, 4.4), '#B3213A'];
const peanuts: Layer = [scatter(6, 82, 94, 42, 4.6), '#A85A24'];
const cashews: Layer = [scatter(5, 90, 82, 30, 4.8), '#F7E3B4'];
const carrot: Layer = [scatter(6, 78, 98, 40, 4.4), '#D9661F'];
const eggs: Layer[] = [
  [circles([[70, 76, 15], [106, 94, 15]]), '#FFFFFF'],
  [circles([[70, 76, 7], [106, 94, 7]]), '#F2B32C'],
];
const lemon: Layer = ['M126 126A26 26 0 0 1 166 104L148 146Z', '#C9D94B'];

export const dishArt: Record<string, readonly Layer[]> = {
  rice: heap('#FFFFFF', '#CBD3C6'),
  roti: disc('#D3AC70', '#E6C48D', '#A8743A'),

  idli: pieces(THREE, '#B9C4BF', '#FFFFFF'),
  'rava-idli': [
    ...pieces(THREE, '#CDB98A', '#F6EACB'),
    [circles([[62, 73, 4], [113, 57, 4], [62, 126, 4]]), '#D9661F'],
  ],
  'masala-dosa': roll('#B86F1D', '#E2A243', '#F0C476'),
  'plain-dosa': [
    ['M32 128L92 34L150 118Q92 146 32 128Z', '#C68433'],
    ['M42 122L92 46L140 114Q92 134 42 122Z', '#EDBD6E'],
  ],
  'rava-dosa': disc('#C68433', '#EBC27C', '#FFF3D6', 26),
  'egg-dosa': [...disc('#C68433', '#EDBD6E', '#2F7D3B', 6), ...eggs],
  pesarattu: disc('#6F8F2C', '#9DB944', '#C9774B', 14),
  uttapam: [...disc('#D9B878', '#F8EBCB', '#C4506A', 9), leaves()],
  'dibba-rotti': [
    ...disc('#A8641E', '#D99A45', '#F0C476', 9),
    [circle(83, 87, 28), '#EFD19A'],
  ],
  garelu: [
    ...pieces(THREE, '#8A5418', '#CF8D35'),
    [circles([[62, 73, 8], [113, 57, 8], [62, 126, 8]]), '#DFE7E7'],
  ],
  'mysore-bonda': pieces(SIX, '#A8641E', '#E0A045'),
  upma: [...heap('#EBD9A8', '#FBF1D2'), leaves(), carrot],
  'semiya-upma': [
    ...heap('#E9C987', '#C99B4A'),
    leaves(),
    carrot,
    [scatter(6, 90, 88, 36, 4), '#6FAE4A'],
  ],
  'ven-pongal': [...heap('#F0D275', '#FBEBAF'), leaves(), cashews],
  poha: [...heap('#EDB92E', '#FBDD7C'), leaves(), peanuts, lemon],
  puri: [
    ...pieces([[66, 76, 34], [118, 62, 32]], '#B9731D', '#E9AB45'),
    [circles([[56, 66, 12], [110, 53, 11]]), '#F6CD80'],
  ],
  'idli-pindi-attu': [
    ...disc('#CFA562', '#F4E2BC', '#D9B878', 20),
    [circle(83, 87, 24), '#E6BF7C'],
  ],
  'karam-dosa': [
    ...roll('#B86F1D', '#E2A243', '#F0C476'),
    ['M44 114L132 58L137 63L52 119Z', '#B5321C'],
  ],
  'atukula-dosa': disc('#D9BE86', '#FFF7E3', '#D8C193', 34),
  'upma-pesarattu': [
    ['M30 122A56 56 0 0 1 142 78L118 134Q72 150 30 122Z', '#6F8F2C'],
    ['M38 119A48 48 0 0 1 134 80L113 128Q74 141 38 119Z', '#9DB944'],
    [circles([[112, 116, 18], [130, 98, 16], [90, 126, 15]]), '#EBD9A8'],
    [scatter(12, 112, 112, 24, 3.2), '#FBF1D2'],
    [scatter(4, 112, 112, 18, 3.4), '#2F7D3B'],
  ],
  pottikkalu: [
    ['M38 118L48 54H94L104 118Z M94 128L104 74H142L152 128Z', '#3F7A34'],
    ['M44 114L53 60H89L98 114Z M100 124L109 79H137L146 124Z', '#5C9440'],
    [circles([[71, 58, 24], [123, 76, 20]]), '#B9C4BF'],
    [circles([[71, 55, 23], [123, 73, 19]]), '#FFFFFF'],
  ],
  ponganalu: [
    ...pieces(SIX, '#A8641E', '#EFCF97'),
    [circles(SIX.map(([x, y]) => [x, y - 2, 10])), '#D99A45'],
    [scatter(9, 88, 90, 46, 3), '#2F7D3B'],
  ],
  'ulli-bajji': [
    ...pieces(THREE, '#A8641E', '#E3A63C'),
    [circles([[62, 73, 15], [113, 57, 15], [62, 126, 15]]), '#C98A2B'],
    [circles([[62, 73, 11], [113, 57, 11], [62, 126, 11]]), '#EDBE62'],
    [circles([[62, 73, 5], [113, 57, 5], [62, 126, 5]]), '#C4506A'],
  ],
  'alasanda-vada': [
    ...pieces(THREE, '#7A3E14', '#B8702A'),
    [scatter(20, 80, 86, 54, 3.4), '#E0B06A'],
    [scatter(7, 80, 86, 48, 3.2), '#2F7D3B'],
  ],
  'biyyapu-ravva-upma': [
    ...heap('#F3EFE0', '#D8D2BC'),
    leaves(),
    [scatter(8, 84, 92, 40, 3.8), '#D8983B'],
    [scatter(4, 90, 86, 32, 4.4), '#B3213A'],
  ],
  'godhuma-ravva-upma': [
    ...heap('#C99B5C', '#E6C592'),
    leaves(),
    carrot,
    [scatter(6, 90, 88, 36, 4.4), '#6FAE4A'],
  ],
  'tomato-bath': [...heap('#E58A4A', '#F6BE8C'), leaves(), cashews],
  uggani: [
    ...heap('#F2CF55', '#FFF0B0'),
    leaves(),
    peanuts,
    ['M96 128Q128 92 166 108Q142 138 104 142Z', '#C9851F'],
    ['M166 108L178 101L174 114Z', '#3F8F3C'],
  ],
  'egg-rice': [
    ...heap('#FBF6E6', '#E3D9BC'),
    [scatter(11, 84, 92, 42, 7), '#F2C230'],
    [scatter(7, 88, 88, 36, 3.6), '#2F7D3B'],
    [scatter(5, 80, 96, 34, 4), '#C4506A'],
  ],
  'masala-rice': [
    ...heap('#D98A3C', '#F3BE82'),
    leaves(),
    [scatter(7, 82, 94, 40, 5), '#C4506A'],
    [scatter(6, 90, 88, 36, 4.2), '#6FAE4A'],
  ],
  'aloo-paratha': [
    ...disc('#B98440', '#DDA95B', '#9A5B1E'),
    ['M68 74H90V92H68Z', '#FFF0A8'],
  ],
  'gobi-paratha': [
    ...disc('#B98440', '#E2B974', '#9A5B1E', 9),
    [scatter(7, 83, 87, 36, 4.4), '#FFF8E4'],
  ],
  'methi-thepla': disc('#B08A3C', '#D9BB62', '#4E7F33', 18),
  'besan-chilla': [...disc('#C98F1E', '#EDBE45', '#B3213A', 7), leaves()],
  'sabudana-khichdi': [...heap('#EFEFE4', '#FFFFFF'), leaves(), peanuts],
  'bread-omelette': [
    ['M36 46H120V130H36Z', '#A8641E'],
    ['M43 53H113V123H43Z', '#F0C95E'],
    [scatter(9, 78, 88, 28, 4.2), '#C4361F'],
    [scatter(6, 78, 88, 20, 3.4), '#2F7D3B'],
  ],
  'ragi-java': bowl('#8A5A44', '#B98A72', 7, 4),

  'veg-biryani': [...heap('#E8A93C', '#FBE3A6'), leaves(), [scatter(6, 82, 94, 34, 7), '#8A4A22']],
  'egg-biryani': [...heap('#E8A93C', '#FBE3A6'), leaves(), ...eggs],
  'chicken-biryani': [
    ...heap('#DE9630', '#FBE3A6'),
    [circles([[72, 78, 17], [108, 96, 15], [72, 116, 13]]), '#9A4A1C'],
    leaves(),
  ],
  'veg-pulao': [
    ...heap('#F4ECCF', '#FFFFFF'),
    [scatter(8, 84, 92, 40, 4.6), '#6FAE4A'],
    carrot,
  ],
  pulihora: [...heap('#E3A91F', '#FFDC73'), leaves(), peanuts, chilli],
  'lemon-rice': [...heap('#F2D53C', '#FFF3A1'), leaves(), peanuts, lemon],
  'tomato-rice': [...heap('#DD6B35', '#F4A878'), leaves()],
  'curd-rice': [
    ...heap('#FFFDF3', '#EFEBD6'),
    leaves(),
    [scatter(8, 88, 90, 40, 4), '#B3213A'],
  ],
  'bisi-bele-bath': [...heap('#C9772B', '#E6A55C'), leaves(), carrot, cashews],
  khichdi: [...heap('#E2B23C', '#F3D57E'), leaves(), [scatter(8, 82, 92, 40, 4), '#7C9A3A']],
  'egg-fried-rice': [
    ...heap('#EBD6A2', '#FFF7E0'),
    [scatter(8, 84, 92, 40, 6), '#F2C230'],
    [scatter(9, 88, 88, 36, 3.6), '#3F8F3C'],
    carrot,
  ],

  samosa: [
    ['M34 122L78 40L112 122Q74 138 34 122Z', '#B9731D'],
    ['M42 118L77 52L104 118Q74 130 42 118Z', '#E5A646'],
    ['M96 100L132 36L162 100Q130 114 96 100Z', '#B9731D'],
    ['M104 97L132 48L154 97Q130 107 104 97Z', '#EDB55E'],
  ],
  'mirchi-bajji': [
    ['M36 70Q90 34 150 52Q104 82 44 88Z', '#C9851F'],
    ['M34 106Q86 78 142 90Q100 118 42 124Z', '#DB9A30'],
    ['M150 52L166 46L160 58Z M142 90L158 86L151 97Z', '#3F8F3C'],
  ],
  punugulu: pieces(
    [[56, 66, 15], [90, 50, 15], [122, 68, 15], [50, 102, 15], [84, 86, 15], [116, 102, 15], [70, 134, 15]],
    '#A8641E',
    '#DD9C42',
  ),
  'onion-pakoda': [
    ...pieces(SIX, '#8A4E14', '#C9812B'),
    [scatter(16, 88, 90, 50, 3.6), '#F0C476'],
  ],
  dhokla: [
    ['M46 52H92V98H46Z M102 44H148V90H102Z M58 108H104V154H58Z', '#C9981F'],
    ['M46 48H92V92H46Z M102 40H148V84H102Z M58 104H104V148H58Z', '#F2CE4B'],
    [scatter(14, 94, 92, 48, 3), '#2F7D3B'],
  ],
  'vada-pav': [
    [circle(88, 90, 48), '#B9731D'],
    [circle(88, 86, 46), '#E3A55A'],
    ['M42 92H134V106H42Z', '#E3B53A'],
    ['M44 104H132V112H44Z', '#4E9A3F'],
  ],
  'bhel-puri': [
    ...heap('#F3E4BE', '#FFF9EA'),
    [scatter(7, 82, 94, 40, 4.6), '#C4361F'],
    leaves(9),
    [scatter(10, 88, 90, 44, 3), '#E3A91F'],
  ],
  murukku: [
    [circle(80, 84, 46), '#C9862B'],
    [circle(80, 84, 38), '#DFE7E7'],
    [circle(80, 84, 32), '#D8983B'],
    [circle(80, 84, 22), '#DFE7E7'],
    [circle(80, 84, 15), '#C9862B'],
    [circle(128, 128, 26), '#C9862B'],
    [circle(128, 128, 18), '#DFE7E7'],
    [circle(128, 128, 12), '#D8983B'],
  ],
  'chana-sundal': [
    ...bowl('#D8A24B', '#EFCB85', 26, 7.4),
    [scatter(9, 100, 100, 44, 3.8), '#2F7D3B'],
  ],
  'sprouts-salad': [
    ...bowl('#A9C46A', '#E6F0BF', 24, 5.6),
    [scatter(7, 100, 100, 40, 5), '#C4361F'],
  ],
  'masala-corn': [
    ...bowl('#E0A91C', '#FFDD57', 34, 6),
    [scatter(7, 100, 100, 42, 3.4), '#2F7D3B'],
  ],
  'boiled-peanuts': bowl('#A8713C', '#D9A870', 22, 7.6),
  'roasted-makhana': bowl('#D9CDB4', '#FFFDF5', 17, 10),
  'fruit-bowl': [
    ...bowl('#F4F0E4', '#E9572B', 6, 15),
    [scatter(6, 100, 100, 50, 10), '#F58A4B'],
    [scatter(9, 104, 96, 42, 6), '#7FB23B'],
    [scatter(8, 96, 104, 36, 5), '#7A2347'],
  ],
  'egg-puff': [
    ['M40 60L104 40L150 100L84 132Z', '#A8641E'],
    ['M46 63L103 46L142 99L85 124Z', '#E2A854'],
    ['M70 70L104 60L120 84L88 98Z', '#FFFFFF'],
    [circle(97, 79, 8), '#F2B32C'],
  ],
};
