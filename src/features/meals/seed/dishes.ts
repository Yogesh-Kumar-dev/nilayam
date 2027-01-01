import type { Diet, MealType } from '../constants';

export type SeedDish = {
  id: string;
  name: string;
  about: string;
  diet: Diet;
  isBase: boolean;
  meals: readonly MealType[];
  /** Pairing ids in the order shown. */
  extras: readonly string[];
  /** The ones already selected. At most two. */
  defaults: readonly string[];
};

type Options = {
  diet?: Diet;
  extras?: readonly string[];
  /** How many of the first extras start selected. */
  selected?: 0 | 1 | 2;
};

const make =
  (meals: readonly MealType[], isBase = false) =>
  (id: string, name: string, about: string, o: Options = {}): SeedDish => {
    const extras = o.extras ?? [];
    return {
      id,
      name,
      about,
      diet: o.diet ?? 'veg',
      isBase,
      meals,
      extras,
      defaults: extras.slice(0, o.selected ?? Math.min(1, extras.length)),
    };
  };

const base = make(['lunch', 'dinner'], true);
const breakfast = make(['breakfast']);
const oneDish = make(['lunch', 'dinner']);
/** Rice dishes that are breakfast too, often from last night's rice. */
const riceDish = make(['breakfast', 'lunch', 'dinner']);
const snack = make(['snack']);
const tiffinOrSnack = make(['breakfast', 'snack']);

const TIFFIN = ['sambar', 'coconut-chutney', 'tomato-chutney', 'allam-chutney', 'palli-chutney'];
const PACHADI = [
  'gongura-pachadi',
  'dosakaya-pachadi',
  'beerakaya-pachadi',
  'dondakaya-pachadi',
  'vankaya-pachadi',
];

export const dishes: readonly SeedDish[] = [
  base('rice', 'Rice', 'Plain steamed rice', {
    extras: ['rasam', 'curd', 'avakaya', 'vadiyalu', 'appadam', 'kandi-podi', ...PACHADI],
    selected: 0,
  }),
  base('roti', 'Roti', 'Whole wheat flatbread', {
    extras: ['curd', 'raita', 'avakaya', ...PACHADI],
    selected: 0,
  }),

  breakfast('idli', 'Idly', 'Steamed rice cakes', {
    extras: [...TIFFIN, 'karam-podi'],
    selected: 2,
  }),
  breakfast('rava-idli', 'Ravva idly', 'Steamed semolina cakes', {
    extras: ['coconut-chutney', 'sambar', 'tomato-chutney'],
  }),
  breakfast('masala-dosa', 'Masala dosa', 'Crisp dosa with potato', {
    extras: TIFFIN,
    selected: 2,
  }),
  breakfast('plain-dosa', 'Minapattu', 'Dosa of rice and urad dal', {
    extras: ['coconut-chutney', 'tomato-chutney', 'palli-chutney', 'sambar', 'karam-podi'],
  }),
  breakfast('rava-dosa', 'Ravva dosa', 'Lacy semolina dosa', {
    extras: ['coconut-chutney', 'sambar', 'allam-chutney'],
  }),
  breakfast('egg-dosa', 'Guddu dosa', 'Dosa with egg spread on top', {
    diet: 'egg',
    extras: ['palli-chutney', 'tomato-chutney', 'karam-podi'],
  }),
  breakfast('pesarattu', 'Pesarattu', 'Green gram dosa', {
    extras: ['allam-chutney', 'coconut-chutney', 'tomato-chutney'],
  }),
  breakfast('uttapam', 'Uthappam', 'Thick dosa with onion', { extras: TIFFIN, selected: 2 }),
  breakfast('dibba-rotti', 'Dibba rotti', 'Thick, crisp-edged rice cake', {
    extras: ['allam-chutney', 'coconut-chutney', 'avakaya'],
  }),
  breakfast('garelu', 'Gari', 'Crisp urad dal vada', {
    extras: ['allam-chutney', 'coconut-chutney', 'sambar'],
  }),
  breakfast('mysore-bonda', 'Mysore bajji', 'Soft, round and fried', {
    extras: ['palli-chutney', 'allam-chutney', 'coconut-chutney'],
  }),
  breakfast('upma', 'Upma', 'Savoury semolina', {
    extras: ['coconut-chutney', 'allam-chutney', 'palli-chutney', 'avakaya'],
  }),
  breakfast('semiya-upma', 'Semya upma', 'Vermicelli with vegetables', {
    extras: ['coconut-chutney', 'tomato-chutney'],
  }),
  breakfast('ven-pongal', 'Katte pongali', 'Soft rice and moong dal', {
    extras: ['sambar', 'coconut-chutney', 'palli-chutney'],
    selected: 2,
  }),
  breakfast('poha', 'Atukula upma', 'Flattened rice with peanuts', {
    extras: ['curd', 'avakaya'],
    selected: 0,
  }),
  breakfast('puri', 'Puri', 'Fried puffed bread', {
    extras: ['potato-bhaji', 'bombay-chutney', 'curd'],
  }),
  breakfast('idli-pindi-attu', 'Idly pindi attu', 'Thick, soft dosa from idly batter', {
    extras: ['palli-chutney', 'allam-chutney', 'coconut-chutney', 'karam-podi'],
  }),
  breakfast('karam-dosa', 'Karam dosa', 'Dosa spread with red chilli paste', {
    extras: ['palli-chutney', 'coconut-chutney', 'bombay-chutney'],
  }),
  breakfast('atukula-dosa', 'Atukula dosa', 'Spongy dosa with flattened rice', {
    extras: ['palli-chutney', 'coconut-chutney', 'tomato-chutney'],
  }),
  breakfast('upma-pesarattu', 'Upma pesarattu', 'Green gram dosa filled with upma', {
    extras: ['allam-chutney', 'coconut-chutney'],
  }),
  breakfast('pottikkalu', 'Pottikkalu', 'Idly steamed in jackfruit leaves', {
    extras: ['coconut-chutney', 'allam-chutney', 'karam-podi'],
  }),
  breakfast('ponganalu', 'Gunta ponganalu', 'Small round dosa-batter puffs', {
    extras: ['palli-chutney', 'coconut-chutney', 'tomato-chutney'],
  }),
  breakfast('ulli-bajji', 'Ulli bajji', 'Onion fried in gram flour batter', {
    extras: ['palli-chutney', 'coconut-chutney', 'allam-chutney'],
  }),
  breakfast('alasanda-vada', 'Alasanda vada', 'Fried cowpea vada', {
    extras: ['allam-chutney', 'palli-chutney', 'coconut-chutney'],
  }),
  breakfast('biyyapu-ravva-upma', 'Biyyapu ravva upma', 'Broken rice, tempered and steamed', {
    extras: ['avakaya', 'coconut-chutney', 'curd'],
  }),
  breakfast('godhuma-ravva-upma', 'Godhuma ravva upma', 'Broken wheat with vegetables', {
    extras: ['coconut-chutney', 'palli-chutney', 'curd', 'avakaya'],
  }),
  breakfast('tomato-bath', 'Tomato bath', 'Soft upma cooked with tomato', {
    extras: ['palli-chutney', 'coconut-chutney'],
  }),
  breakfast('uggani', 'Uggani bajji', 'Spiced puffed rice with chilli bajji', {
    extras: ['palli-chutney', 'coconut-chutney'],
    selected: 0,
  }),
  breakfast('pulusu-uppindi', 'Pulusu uppindi', 'Rice flour and tamarind, cooked dry', {
    extras: ['curd', 'avakaya'],
  }),
  breakfast('majjiga-upma', 'Majjiga upma', 'Upma made with buttermilk', {
    extras: ['avakaya', 'allam-chutney'],
  }),
  breakfast('ragi-dosa', 'Ragi dosa', 'Thin finger millet dosa', {
    extras: ['palli-chutney', 'coconut-chutney', 'allam-chutney'],
  }),
  breakfast('jonna-dosa', 'Jonna dosa', 'Jowar dosa', {
    extras: ['palli-chutney', 'tomato-chutney', 'coconut-chutney'],
  }),
  breakfast('patoli', 'Patoli', 'Coarse ground dal, crumbled and fried', {
    extras: ['curd', 'avakaya'],
    selected: 0,
  }),
  riceDish('egg-rice', 'Egg rice', 'Rice tossed with scrambled egg', {
    diet: 'egg',
    extras: ['raita', 'curd'],
    selected: 0,
  }),
  riceDish('masala-rice', 'Masala rice', 'Rice fried with onion and spices', {
    extras: ['raita', 'curd', 'appadam', 'vadiyalu'],
  }),

  // From elsewhere, for variety
  breakfast('aloo-paratha', 'Aloo paratha', 'Potato-stuffed flatbread', {
    extras: ['curd', 'avakaya', 'mint-chutney'],
    selected: 2,
  }),
  breakfast('gobi-paratha', 'Gobi paratha', 'Cauliflower-stuffed flatbread', {
    extras: ['curd', 'avakaya'],
    selected: 2,
  }),
  breakfast('methi-thepla', 'Menthikura chapati', 'Fenugreek flatbread', {
    extras: ['curd', 'avakaya'],
  }),
  breakfast('besan-chilla', 'Senagapindi attu', 'Gram flour pancake', {
    extras: ['mint-chutney', 'tomato-chutney', 'curd'],
  }),
  breakfast('sabudana-khichdi', 'Saggubiyyam upma', 'Tapioca pearls with peanuts', {
    extras: ['curd'],
  }),
  breakfast('bread-omelette', 'Bread omelette', 'Egg cooked onto toast', {
    diet: 'egg',
    extras: ['mint-chutney', 'tomato-chutney'],
    selected: 0,
  }),
  breakfast('ragi-java', 'Ragi java', 'Finger millet porridge with buttermilk', {
    extras: ['avakaya'],
    selected: 0,
  }),

  oneDish('veg-biryani', 'Veg biryani', 'Layered rice with vegetables', {
    extras: ['raita', 'mirchi-salan', 'curd'],
  }),
  oneDish('egg-biryani', 'Egg biryani', 'Layered rice with eggs', {
    diet: 'egg',
    extras: ['raita', 'mirchi-salan'],
  }),
  oneDish('chicken-biryani', 'Chicken biryani', 'Layered rice with chicken', {
    diet: 'nonveg',
    extras: ['raita', 'mirchi-salan'],
    selected: 2,
  }),
  oneDish('veg-pulao', 'Veg pulao', 'Lightly spiced rice', {
    extras: ['raita', 'curd'],
  }),
  oneDish('pulihora', 'Pulihora', 'Tamarind rice', {
    extras: ['curd', 'appadam', 'vadiyalu'],
  }),
  riceDish('lemon-rice', 'Lemon rice', 'Rice with lemon and peanuts', {
    extras: ['curd', 'appadam', 'vadiyalu', 'avakaya'],
  }),
  riceDish('tomato-rice', 'Tomato rice', 'Rice cooked with tomato', {
    extras: ['raita', 'curd', 'appadam', 'vadiyalu'],
  }),
  oneDish('curd-rice', 'Curd rice', 'Cool, tempered curd rice', {
    extras: ['avakaya', 'vadiyalu', 'appadam'],
  }),
  oneDish('mamidikaya-pulihora', 'Mamidikaya pulihora', 'Rice with raw mango', {
    extras: ['curd', 'appadam', 'vadiyalu'],
  }),
  oneDish('gongura-pulihora', 'Gongura pulihora', 'Rice with sorrel leaves', {
    extras: ['curd', 'appadam', 'vadiyalu'],
  }),
  oneDish('kobbari-annam', 'Coconut rice', 'Rice with fresh coconut', {
    extras: ['curd', 'appadam', 'vadiyalu'],
  }),
  oneDish('pulagam', 'Pulagam', 'Rice and dal cooked soft together', {
    extras: ['coconut-chutney', 'pachi-pulusu', 'palli-chutney'],
  }),
  // Eaten in place of rice. A curry is added to the meal as another dish.
  oneDish('ragi-sangati', 'Ragi sangati', 'Soft finger millet ball', {
    extras: ['palli-chutney', 'pachi-pulusu', 'gongura-pachadi', 'curd'],
  }),
  oneDish('jonna-rotte', 'Jonna rotti', 'Jowar flatbread', {
    extras: ['palli-chutney', 'vankaya-pachadi', 'gongura-pachadi', 'curd'],
  }),
  oneDish('kodi-pulao', 'Chicken pulao', 'Spiced rice with chicken', {
    diet: 'nonveg',
    extras: ['raita', 'mirchi-salan'],
  }),
  oneDish('royyala-pulao', 'Royyala pulao', 'Spiced rice with prawns', {
    diet: 'nonveg',
    extras: ['raita', 'mirchi-salan'],
  }),
  oneDish('bisi-bele-bath', 'Bisi bele bath', 'Rice, dal and vegetables', {
    extras: ['appadam', 'raita', 'vadiyalu'],
  }),
  oneDish('khichdi', 'Khichdi', 'Soft rice and dal', {
    extras: ['curd', 'avakaya', 'appadam', 'vadiyalu'],
  }),
  oneDish('egg-fried-rice', 'Egg fried rice', 'Wok-tossed rice with egg', {
    diet: 'egg',
  }),

  snack('samosa', 'Samosa', 'Fried pastry with potato', {
    extras: ['mint-chutney', 'tamarind-chutney'],
  }),
  snack('mirchi-bajji', 'Mirchi bajji', 'Batter-fried chillies', {
    extras: ['coconut-chutney', 'palli-chutney'],
    selected: 0,
  }),
  tiffinOrSnack('punugulu', 'Punugulu', 'Fried batter bites', {
    extras: ['palli-chutney', 'allam-chutney', 'coconut-chutney'],
  }),
  snack('onion-pakoda', 'Onion pakodi', 'Crisp onion fritters', {
    extras: ['mint-chutney', 'tomato-chutney'],
    selected: 0,
  }),
  snack('aratikaya-bajji', 'Aratikaya bajji', 'Raw banana fried in gram flour batter', {
    extras: ['palli-chutney', 'coconut-chutney'],
    selected: 0,
  }),
  snack('perugu-vada', 'Perugu vada', 'Soft vada soaked in curd'),
  snack('chekkalu', 'Chekkalu', 'Thin, crisp rice flour rounds'),
  snack('chegodi', 'Chegodilu', 'Crunchy rice flour rings'),
  snack('dhokla', 'Dhokla', 'Steamed gram flour cake', {
    extras: ['mint-chutney', 'tamarind-chutney'],
  }),
  snack('vada-pav', 'Vada pav', 'Potato fritter in a bun', {
    extras: ['mint-chutney', 'tamarind-chutney'],
  }),
  snack('bhel-puri', 'Bhel puri', 'Puffed rice with chutneys', {}),
  snack('murukku', 'Murukulu', 'Crunchy rice spirals', {}),
  snack('chana-sundal', 'Senagala guggillu', 'Chickpeas with coconut'),
  snack('sprouts-salad', 'Sprouts salad', 'Moong sprouts with lemon'),
  snack('masala-corn', 'Masala corn', 'Buttered sweet corn', {}),
  snack('boiled-peanuts', 'Boiled peanuts', 'Peanuts boiled with salt', {}),
  snack('roasted-makhana', 'Roasted lotus seeds', 'Fox nuts roasted in ghee', {}),
  snack('fruit-bowl', 'Fruit bowl', 'Cut seasonal fruit'),
  snack('banana', 'Banana', 'Aratipandu'),
  snack('apple', 'Apple', 'Fresh, whole or cut'),
  snack('grapes', 'Grapes', 'Draksha, green or black'),
  snack('orange', 'Orange', 'Kamala pandu, peeled'),
  snack('sweet-lime', 'Sweet lime', 'Battayi, also called mosambi'),
  snack('guava', 'Guava', 'Jamakaya, crisp or ripe'),
  snack('papaya', 'Papaya', 'Boppayi, ripe and cut'),
  snack('pomegranate', 'Pomegranate', 'Danimma'),
  snack('mango', 'Mango', 'Mamidi pandu, ripe and sweet'),
  snack('watermelon', 'Watermelon', 'Puchakaya, in slices'),
  snack('muskmelon', 'Muskmelon', 'Kharbuja, in slices'),
  snack('sapota', 'Sapota', 'Soft and sweet, also called chikoo'),
  snack('pineapple', 'Pineapple', 'Anasa pandu, in pieces'),
  snack('custard-apple', 'Custard apple', 'Sitaphalam'),
  snack('egg-puff', 'Egg puff', 'Flaky pastry with egg', {
    diet: 'egg',
  }),
];
