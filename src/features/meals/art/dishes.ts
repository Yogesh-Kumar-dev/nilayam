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

/** A citrus fruit cut across, with its segments. */
const cut = (skin: string, pith: string, flesh: string): Layer[] => [
  [circle(100, 100, 48), skin],
  [circle(100, 100, 43), pith],
  [
    Array.from({ length: 9 }, (_, i) => {
      const at = (turn: number, away: number) =>
        `${(100 + away * Math.cos(turn)).toFixed(1)} ${(100 + away * Math.sin(turn)).toFixed(1)}`;
      const turn = (i * 2 * Math.PI) / 9;
      return `M${at(turn, 7)}L${at(turn - 0.28, 36)}Q${at(turn, 44)} ${at(turn + 0.28, 36)}Z`;
    }).join(''),
    flesh,
  ],
];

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
  'pulusu-uppindi': [...heap('#C98F4E', '#E3B67C'), leaves(), peanuts, chilli],
  'majjiga-upma': [...heap('#F5F0DC', '#FFFFFF'), leaves(), chilli],
  'ragi-dosa': disc('#5E3A2C', '#8A5A44', '#B98A72', 24),
  'jonna-dosa': [...disc('#BFA777', '#E9DBB6', '#C9AE78', 24), leaves(6)],
  patoli: [...heap('#D39A32', '#F0C766'), leaves(), [scatter(7, 82, 94, 40, 4.4), '#C4506A']],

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
  'mamidikaya-pulihora': [
    ...heap('#F0DC6A', '#FFF6BE'),
    leaves(),
    peanuts,
    [scatter(8, 88, 90, 42, 4.6), '#A9C94B'],
  ],
  'gongura-pulihora': [...heap('#A3A046', '#CFCB7C'), leaves(9), peanuts, chilli],
  'kobbari-annam': [...heap('#FBFAF2', '#E6E2D2'), leaves(5), cashews, chilli],
  pulagam: [...heap('#EFE0A4', '#FFF6D2'), [scatter(9, 84, 92, 42, 4), '#8FA34A']],
  'ragi-sangati': [
    [circle(86, 90, 50), '#4E2E24'],
    [circle(86, 87, 48), '#7A4A38'],
    [circle(74, 72, 15), '#93604C'],
    [circle(86, 84, 9), '#F2C230'],
  ],
  'jonna-rotte': disc('#B9A67C', '#E6DABB', '#A08A5A', 18),
  'kodi-pulao': [
    ...heap('#D9B56A', '#F8E8BC'),
    [circles([[70, 80, 16], [106, 92, 16], [78, 120, 13]]), '#A85A22'],
    leaves(9),
  ],
  'royyala-pulao': [
    ...heap('#E8B45C', '#FBE6B4'),
    [circles([[66, 78, 11], [98, 70, 11], [108, 102, 11], [72, 114, 11]]), '#F28A5A'],
    [circles([[70, 81, 5], [102, 73, 5], [112, 105, 5], [76, 117, 5]]), '#FBE6B4'],
    leaves(6),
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
  'aratikaya-bajji': [
    ...pieces([[64, 66, 24], [114, 76, 24], [72, 122, 24]], '#A8641E', '#E0A23C'),
    [circles([[60, 60, 9], [110, 70, 9], [68, 116, 9]]), '#F2C874'],
  ],
  'perugu-vada': [
    ...bowl('#FBFBF6', '#FFFFFF', 3, 6),
    [circles([[80, 86, 22], [122, 92, 22], [98, 128, 20]]), '#EAD9B4'],
    [circles([[80, 86, 6], [122, 92, 6], [98, 128, 6]]), '#FBFBF6'],
    [scatter(10, 100, 100, 46, 3.2), '#2F7D3B'],
    [scatter(7, 96, 104, 42, 3), '#B3213A'],
  ],
  chekkalu: [
    ...pieces([[66, 70, 30], [118, 62, 28], [84, 122, 30]], '#B97A2A', '#E8B65E'),
    [scatter(18, 88, 86, 52, 3), '#9A5A1C'],
  ],
  chegodi: [
    [circles([[62, 68, 21], [112, 58, 21], [58, 120, 21], [108, 110, 21]]), '#B5651C'],
    [circles([[62, 66, 20], [112, 56, 20], [58, 118, 20], [108, 108, 20]]), '#DB8F35'],
    [circles([[62, 67, 11], [112, 57, 11], [58, 119, 11], [108, 109, 11]]), '#DFE7E7'],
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
  banana: [
    ['M44 62Q40 134 112 144Q144 148 160 126Q104 124 66 56Z', '#D9A520'],
    ['M50 60Q50 126 112 136Q138 140 156 126Q104 122 64 56Z', '#FADB4E'],
    ['M42 64L48 48L60 48L68 60Z M154 130L160 120L167 125L161 133Z', '#6B4A1E'],
  ],
  apple: [
    ['M100 74Q82 60 66 74Q48 92 60 124Q72 154 90 152Q100 148 110 152Q128 154 140 124Q152 92 134 74Q118 60 100 74Z', '#B3202A'],
    ['M100 79Q84 66 70 78Q54 94 65 122Q75 148 90 147Q100 143 110 147Q125 148 135 122Q146 94 130 78Q116 66 100 79Z', '#D8323A'],
    [circle(76, 94, 8), '#F08A86'],
    ['M97 76L95 50L102 49L103 76Z', '#6B4A1E'],
    ['M103 62Q116 40 138 50Q126 68 103 62Z', '#4E9A3F'],
  ],
  grapes: [
    ['M97 62L96 42L103 41L104 62Z', '#6B4A1E'],
    [
      circles([
        [70, 74, 15], [98, 70, 15], [126, 74, 15], [82, 98, 15], [112, 98, 15],
        [96, 122, 15], [124, 118, 13], [72, 118, 13], [104, 145, 13],
      ]),
      '#6A3478',
    ],
    [
      circles([
        [66, 70, 5], [94, 66, 5], [122, 70, 5], [78, 94, 5], [108, 94, 5],
        [92, 118, 5], [121, 114, 4], [69, 114, 4], [101, 141, 4],
      ]),
      '#B98AC6',
    ],
  ],
  orange: cut('#E8791C', '#FCE3BE', '#F79A32'),
  'sweet-lime': cut('#9DB83A', '#F6F8DC', '#DDE38A'),
  guava: [
    [circle(100, 100, 48), '#7FA83A'],
    [circle(100, 100, 43), '#F4F3D2'],
    [circle(100, 100, 25), '#EFE6B4'],
    [scatter(20, 100, 100, 23, 2.8), '#B99A4E'],
  ],
  papaya: [
    ['M100 36Q142 76 138 116Q132 160 100 162Q68 160 62 116Q58 76 100 36Z', '#D9922A'],
    ['M100 44Q135 80 132 115Q127 153 100 155Q73 153 68 115Q65 80 100 44Z', '#F58A3C'],
    ['M100 76Q118 98 115 116Q112 134 100 136Q88 134 85 116Q82 98 100 76Z', '#FBC06A'],
    [scatter(16, 100, 111, 17, 4), '#33261F'],
  ],
  pomegranate: [
    ['M84 62L80 40L93 50L100 36L107 50L120 40L116 62Z', '#A3262E'],
    [circle(100, 106, 47), '#A3262E'],
    [circle(100, 104, 44), '#C93A3E'],
    ['M74 94Q100 74 128 94Q134 126 100 138Q66 126 74 94Z', '#F8E3C2'],
    [scatter(18, 100, 107, 22, 5), '#B3132F'],
  ],
  mango: [
    ['M58 118Q50 78 88 58Q128 42 146 82Q158 124 122 146Q78 162 58 118Z', '#E08A1E'],
    ['M63 116Q57 82 90 63Q125 49 141 84Q151 121 119 140Q81 154 63 116Z', '#F9B934'],
    ['M118 62Q140 74 138 104Q126 84 106 74Z', '#F0803A'],
    ['M92 60L90 44L97 43L98 58Z', '#6B4A1E'],
    ['M97 50Q116 30 140 42Q124 60 97 50Z', '#4E9A3F'],
  ],
  watermelon: [
    ['M38 78H162Q158 142 100 144Q42 142 38 78Z', '#2F7D3B'],
    ['M46 78H154Q150 134 100 136Q50 134 46 78Z', '#E6F0BF'],
    ['M52 78H148Q144 128 100 130Q56 128 52 78Z', '#E5404A'],
    [circles([[72, 92, 3.4], [92, 90, 3.4], [112, 92, 3.4], [130, 90, 3.4], [84, 108, 3.4], [104, 110, 3.4], [122, 106, 3.4]]), '#2B1B1B'],
  ],
  muskmelon: [
    ['M40 66Q60 124 124 118Q146 114 156 96Q92 104 62 54Z', '#B9B36A'],
    ['M47 64Q66 114 124 110Q140 107 150 97Q92 102 62 56Z', '#F7A95C'],
    ['M44 104Q64 160 126 154Q146 150 156 134Q94 142 66 94Z', '#B9B36A'],
    ['M51 103Q70 150 126 146Q141 143 150 135Q94 140 66 96Z', '#F7A95C'],
  ],
  sapota: [
    [circle(76, 84, 33), '#7A4E2A'],
    [circle(75, 82, 30), '#A06C3E'],
    [circle(120, 118, 35), '#7A4E2A'],
    [circle(120, 118, 31), '#D99A5E'],
    ['M114 98Q122 110 114 122Q106 110 114 98Z M128 114Q136 126 128 138Q120 126 128 114Z', '#2B1B1B'],
  ],
  pineapple: [
    ['M100 70L64 44L88 48L84 24L100 42L116 24L112 48L136 44Z', '#3F8F3C'],
    ['M100 62Q138 64 138 112Q136 160 100 162Q64 160 62 112Q62 64 100 62Z', '#C9861F'],
    ['M100 67Q133 69 133 112Q131 155 100 157Q69 155 67 112Q67 69 100 67Z', '#F2B93A'],
    [scatter(20, 100, 112, 29, 4), '#B5731C'],
  ],
  'custard-apple': [
    [circle(100, 104, 44), '#5E8A3E'],
    [
      circles([
        [100, 62, 13], [72, 74, 13], [128, 74, 13], [58, 100, 13], [142, 100, 13], [66, 128, 13],
        [134, 128, 13], [88, 144, 13], [114, 144, 13], [86, 92, 14], [114, 92, 14], [100, 118, 15],
      ]),
      '#9BC06C',
    ],
    ['M97 52L95 36L102 35L103 52Z', '#6B4A1E'],
  ],
  'egg-puff': [
    ['M40 60L104 40L150 100L84 132Z', '#A8641E'],
    ['M46 63L103 46L142 99L85 124Z', '#E2A854'],
    ['M70 70L104 60L120 84L88 98Z', '#FFFFFF'],
    [circle(97, 79, 8), '#F2B32C'],
  ],
};
