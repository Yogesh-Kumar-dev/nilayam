import type { Allergen, Diet, MealType } from '../constants';

export type SeedDish = {
  id: string;
  name: string;
  about: string;
  diet: Diet;
  isBase: boolean;
  meals: readonly MealType[];
  allergens: readonly Allergen[];
  /** Pairing ids in the order shown. */
  extras: readonly string[];
  /** The ones already selected. At most two. */
  defaults: readonly string[];
};

type Options = {
  diet?: Diet;
  allergens?: readonly Allergen[];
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
      allergens: o.allergens ?? [],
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

export const dishes: readonly SeedDish[] = [
  base('rice', 'Rice', 'Plain steamed rice', {
    extras: ['rasam', 'curd', 'avakaya', 'vadiyalu', 'appadam', 'kandi-podi'],
    selected: 0,
  }),
  base('roti', 'Roti', 'Whole wheat flatbread', {
    allergens: ['gluten'],
    extras: ['curd', 'raita', 'avakaya'],
    selected: 0,
  }),

  breakfast('idli', 'Idly', 'Steamed rice cakes', {
    extras: [...TIFFIN, 'karam-podi'],
    selected: 2,
  }),
  breakfast('rava-idli', 'Ravva idly', 'Steamed semolina cakes', {
    allergens: ['gluten', 'dairy', 'tree_nut'],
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
    allergens: ['gluten'],
    extras: ['coconut-chutney', 'sambar', 'allam-chutney'],
  }),
  breakfast('egg-dosa', 'Guddu dosa', 'Dosa with egg spread on top', {
    diet: 'egg',
    allergens: ['egg'],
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
    allergens: ['gluten', 'dairy'],
    extras: ['palli-chutney', 'allam-chutney', 'coconut-chutney'],
  }),
  breakfast('upma', 'Upma', 'Savoury semolina', {
    allergens: ['gluten', 'tree_nut'],
    extras: ['coconut-chutney', 'allam-chutney', 'palli-chutney', 'avakaya'],
  }),
  breakfast('semiya-upma', 'Semya upma', 'Vermicelli with vegetables', {
    allergens: ['gluten', 'tree_nut'],
    extras: ['coconut-chutney', 'tomato-chutney'],
  }),
  breakfast('ven-pongal', 'Katte pongali', 'Soft rice and moong dal', {
    allergens: ['dairy', 'tree_nut'],
    extras: ['sambar', 'coconut-chutney', 'palli-chutney'],
    selected: 2,
  }),
  breakfast('poha', 'Atukula upma', 'Flattened rice with peanuts', {
    allergens: ['peanut'],
    extras: ['curd', 'avakaya'],
    selected: 0,
  }),
  breakfast('puri', 'Puri', 'Fried puffed bread', {
    allergens: ['gluten'],
    extras: ['potato-bhaji', 'bombay-chutney', 'curd'],
  }),
  breakfast('idli-pindi-attu', 'Idly pindi attu', 'Thick, soft dosa from idly batter', {
    extras: ['palli-chutney', 'allam-chutney', 'coconut-chutney', 'karam-podi'],
  }),
  breakfast('karam-dosa', 'Karam dosa', 'Dosa spread with red chilli paste', {
    extras: ['palli-chutney', 'coconut-chutney', 'bombay-chutney'],
  }),
  breakfast('atukula-dosa', 'Atukula dosa', 'Spongy dosa with flattened rice', {
    allergens: ['dairy'],
    extras: ['palli-chutney', 'coconut-chutney', 'tomato-chutney'],
  }),
  breakfast('upma-pesarattu', 'Upma pesarattu', 'Green gram dosa filled with upma', {
    allergens: ['gluten', 'tree_nut'],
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
    allergens: ['gluten'],
    extras: ['coconut-chutney', 'palli-chutney', 'curd', 'avakaya'],
  }),
  breakfast('tomato-bath', 'Tomato bath', 'Soft upma cooked with tomato', {
    allergens: ['gluten', 'tree_nut'],
    extras: ['palli-chutney', 'coconut-chutney'],
  }),
  breakfast('uggani', 'Uggani bajji', 'Spiced puffed rice with chilli bajji', {
    allergens: ['peanut'],
    extras: ['palli-chutney', 'coconut-chutney'],
    selected: 0,
  }),
  riceDish('egg-rice', 'Egg rice', 'Rice tossed with scrambled egg', {
    diet: 'egg',
    allergens: ['egg'],
    extras: ['raita', 'curd'],
    selected: 0,
  }),
  riceDish('masala-rice', 'Masala rice', 'Rice fried with onion and spices', {
    extras: ['raita', 'curd', 'appadam', 'vadiyalu'],
  }),

  // From elsewhere, for variety
  breakfast('aloo-paratha', 'Aloo paratha', 'Potato-stuffed flatbread', {
    allergens: ['gluten', 'dairy'],
    extras: ['curd', 'avakaya', 'mint-chutney'],
    selected: 2,
  }),
  breakfast('gobi-paratha', 'Gobi paratha', 'Cauliflower-stuffed flatbread', {
    allergens: ['gluten', 'dairy'],
    extras: ['curd', 'avakaya'],
    selected: 2,
  }),
  breakfast('methi-thepla', 'Methi thepla', 'Fenugreek flatbread', {
    allergens: ['gluten', 'dairy'],
    extras: ['curd', 'avakaya'],
  }),
  breakfast('besan-chilla', 'Besan chilla', 'Gram flour pancake', {
    extras: ['mint-chutney', 'tomato-chutney', 'curd'],
  }),
  breakfast('sabudana-khichdi', 'Saggubiyyam upma', 'Tapioca pearls with peanuts', {
    allergens: ['peanut'],
    extras: ['curd'],
  }),
  breakfast('bread-omelette', 'Bread omelette', 'Egg cooked onto toast', {
    diet: 'egg',
    allergens: ['egg', 'gluten', 'dairy'],
    extras: ['mint-chutney', 'tomato-chutney'],
    selected: 0,
  }),
  breakfast('ragi-java', 'Ragi java', 'Finger millet porridge with buttermilk', {
    allergens: ['dairy'],
    extras: ['avakaya'],
    selected: 0,
  }),

  oneDish('veg-biryani', 'Veg biryani', 'Layered rice with vegetables', {
    allergens: ['dairy', 'tree_nut'],
    extras: ['raita', 'mirchi-salan', 'curd'],
  }),
  oneDish('egg-biryani', 'Egg biryani', 'Layered rice with eggs', {
    diet: 'egg',
    allergens: ['egg', 'dairy', 'tree_nut'],
    extras: ['raita', 'mirchi-salan'],
  }),
  oneDish('chicken-biryani', 'Chicken biryani', 'Layered rice with chicken', {
    diet: 'nonveg',
    allergens: ['dairy', 'tree_nut'],
    extras: ['raita', 'mirchi-salan'],
    selected: 2,
  }),
  oneDish('veg-pulao', 'Veg pulao', 'Lightly spiced rice', {
    allergens: ['dairy', 'tree_nut'],
    extras: ['raita', 'curd'],
  }),
  oneDish('pulihora', 'Pulihora', 'Tamarind rice', {
    allergens: ['peanut', 'sesame'],
    extras: ['curd', 'appadam', 'vadiyalu'],
  }),
  riceDish('lemon-rice', 'Lemon rice', 'Rice with lemon and peanuts', {
    allergens: ['peanut'],
    extras: ['curd', 'appadam', 'vadiyalu', 'avakaya'],
  }),
  riceDish('tomato-rice', 'Tomato rice', 'Rice cooked with tomato', {
    extras: ['raita', 'curd', 'appadam', 'vadiyalu'],
  }),
  oneDish('curd-rice', 'Curd rice', 'Cool, tempered curd rice', {
    allergens: ['dairy'],
    extras: ['avakaya', 'vadiyalu', 'appadam'],
  }),
  oneDish('bisi-bele-bath', 'Bisi bele bath', 'Rice, dal and vegetables', {
    allergens: ['dairy', 'tree_nut'],
    extras: ['appadam', 'raita', 'vadiyalu'],
  }),
  oneDish('khichdi', 'Khichdi', 'Soft rice and dal', {
    allergens: ['dairy'],
    extras: ['curd', 'avakaya', 'appadam', 'vadiyalu'],
  }),
  oneDish('egg-fried-rice', 'Egg fried rice', 'Wok-tossed rice with egg', {
    diet: 'egg',
    allergens: ['egg', 'soy', 'gluten'],
  }),

  snack('samosa', 'Samosa', 'Fried pastry with potato', {
    allergens: ['gluten'],
    extras: ['mint-chutney', 'tamarind-chutney'],
  }),
  snack('mirchi-bajji', 'Mirchi bajji', 'Batter-fried chillies', {
    allergens: ['sesame'],
    extras: ['coconut-chutney', 'palli-chutney'],
    selected: 0,
  }),
  tiffinOrSnack('punugulu', 'Punugulu', 'Fried batter bites', {
    allergens: ['gluten'],
    extras: ['palli-chutney', 'allam-chutney', 'coconut-chutney'],
  }),
  snack('onion-pakoda', 'Onion pakoda', 'Crisp onion fritters', {
    extras: ['mint-chutney', 'tomato-chutney'],
    selected: 0,
  }),
  snack('dhokla', 'Dhokla', 'Steamed gram flour cake', {
    allergens: ['dairy'],
    extras: ['mint-chutney', 'tamarind-chutney'],
  }),
  snack('vada-pav', 'Vada pav', 'Potato fritter in a bun', {
    allergens: ['gluten', 'peanut'],
    extras: ['mint-chutney', 'tamarind-chutney'],
  }),
  snack('bhel-puri', 'Bhel puri', 'Puffed rice with chutneys', {
    allergens: ['gluten', 'peanut'],
  }),
  snack('murukku', 'Murukku', 'Crunchy rice spirals', { allergens: ['sesame', 'dairy'] }),
  snack('chana-sundal', 'Chana sundal', 'Chickpeas with coconut'),
  snack('sprouts-salad', 'Sprouts salad', 'Moong sprouts with lemon'),
  snack('masala-corn', 'Masala corn', 'Buttered sweet corn', { allergens: ['dairy'] }),
  snack('boiled-peanuts', 'Boiled peanuts', 'Peanuts boiled with salt', { allergens: ['peanut'] }),
  snack('roasted-makhana', 'Roasted makhana', 'Fox nuts roasted in ghee', { allergens: ['dairy'] }),
  snack('fruit-bowl', 'Fruit bowl', 'Cut seasonal fruit'),
  snack('egg-puff', 'Egg puff', 'Flaky pastry with egg', {
    diet: 'egg',
    allergens: ['egg', 'gluten', 'dairy'],
  }),
];
