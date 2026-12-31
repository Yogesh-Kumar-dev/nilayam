/** What is in the bowl: the colour, then the bits on top. */
export type BowlArt = {
  fill: string;
  bits: string;
  count: number;
  /** Bit size as a share of the bowl's radius. */
  size: number;
};

const b = (fill: string, bits: string, count: number, size = 0.1): BowlArt => ({
  fill,
  bits,
  count,
  size,
});

const LEAF = '#2F7D3B';
const PANEER = '#FFF6E0';

export const pairingArt: Record<string, BowlArt> = {
  'coconut-chutney': b('#F4F6EA', '#4C8F45', 5),
  'tomato-chutney': b('#C4361F', '#7A1F12', 6),
  'allam-chutney': b('#7D4420', '#D9A05B', 6),
  'palli-chutney': b('#D0A067', '#8C5A2B', 6),
  'bombay-chutney': b('#F2D05A', '#C4506A', 6, 0.12),
  'mint-chutney': b('#4E9A3F', '#2C6A2A', 6),
  'tamarind-chutney': b('#4A2318', '#8A4A35', 4),
  'kandi-podi': b('#E0A83A', '#B3701C', 14, 0.07),
  'karam-podi': b('#B5321C', '#E07A3E', 14, 0.07),
  'potato-bhaji': b('#E3B53A', '#FBE9A9', 7, 0.2),
  rasam: b('#A8431B', LEAF, 4),
  curd: b('#FFFFFF', '#E3E8E4', 3),
  raita: b('#F7F8F2', '#C4506A', 7),
  'mirchi-salan': b('#9A6A2E', '#5E8F3A', 4, 0.22),
  avakaya: b('#A3201A', '#F0B43C', 6),
  vadiyalu: b('#E9D9B4', '#B98440', 9, 0.17),
  appadam: b('#F0D08A', '#C9973F', 11, 0.08),

  sambar: b('#C9641C', LEAF, 5),
  'tomato-pappu': b('#E08A2E', '#C4361F', 6, 0.15),
  'mudda-pappu': b('#F2C94A', '#FFF1B8', 3, 0.2),
  'dosakaya-pappu': b('#E6B43A', '#FBF3C4', 6, 0.18),
  'vankaya-kura': b('#7A4A2A', '#5A2A66', 8, 0.17),
  'chikkudikaya-kura': b('#6E8F3A', '#C2D68A', 9, 0.15),
  'potato-curry': b('#D98A2E', '#F7DE8E', 6, 0.23),
  'carrot-curry': b('#E8822E', '#FBB56B', 13, 0.12),
  'meal-maker-curry': b('#9A5526', '#D9B07A', 7, 0.21),
  'tomato-meal-maker': b('#C9401F', '#DDB27C', 7, 0.21),
  'soya-chunks-curry': b('#8A4A22', '#C99A62', 26, 0.08),
  'tomato-soya-chunks': b('#BF3F20', '#D9A472', 26, 0.08),
  'egg-kura': b('#A85A22', '#FFFFFF', 3, 0.28),
  'egg-omelette': b('#F5CE55', '#C4506A', 9, 0.09),
  'chicken-fry': b('#6E2F14', '#B5672E', 7, 0.22),
  'gongura-pappu': b('#A98A2C', '#5C6B22', 9, 0.14),
  'palakura-pappu': b('#D9B23A', '#3F7A34', 9, 0.14),
  'dal-tadka': b('#EDB52F', LEAF, 6),
  'dal-makhani': b('#5A2C1E', '#F3E3CF', 3, 0.14),
  'majjiga-pulusu': b('#F6EBB5', '#6FAE4A', 6, 0.15),
  'kadhi-pakora': b('#F1D25A', '#B9731D', 5, 0.22),
  'gutti-vankaya': b('#8A4A22', '#4B2250', 4, 0.26),
  'bendakaya-fry': b('#5E7F2E', '#BBD06F', 9, 0.14),
  'dondakaya-fry': b('#7D8F34', '#D6DE9A', 7, 0.17),
  'aloo-vepudu': b('#B8691F', '#F0C25A', 8, 0.18),
  'beerakaya-curry': b('#A9BF63', '#E9F2C6', 7, 0.17),
  'cabbage-poriyal': b('#DDE6A8', '#FAFCE8', 14, 0.12),
  'beans-poriyal': b('#5C9440', '#F6F8EC', 12, 0.09),
  'tomato-curry': b('#CF4524', '#F08A5C', 6, 0.18),
  'palak-paneer': b('#3F7A34', PANEER, 4, 0.2),
  'paneer-butter-masala': b('#DB7426', PANEER, 4, 0.2),
  rajma: b('#8E2F1C', '#BC5C41', 11, 0.13),
  chole: b('#8F4A1E', '#E0AE62', 10, 0.15),
  'aloo-gobi': b('#D9A02E', '#FFF4D2', 7, 0.19),
  'veg-kurma': b('#EBCF94', '#E07A2E', 6, 0.14),
  'baingan-bharta': b('#6B3A2A', '#A56A4C', 9, 0.13),
  'kodiguddu-pulusu': b('#B5481C', '#FFFFFF', 3, 0.28),
  'egg-bhurji': b('#F0C63C', '#FFF1B0', 13, 0.14),
  'kodi-kura': b('#A8431B', '#D98A4C', 5, 0.24),
  'gongura-chicken': b('#66601F', '#B5793C', 5, 0.24),
  'mutton-curry': b('#5E2415', '#96503A', 5, 0.24),
  'chepala-pulusu': b('#C2461C', '#F1D3B4', 3, 0.27),
  'royyala-iguru': b('#B8461F', '#F7A07A', 6, 0.19),
};
