import type { Allergen, Diet, MealType } from '../constants';

export type SeedDish = {
  id: string;
  name: string;
  about: string;
  prepMinutes: number;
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
  (id: string, name: string, about: string, prepMinutes: number, o: Options = {}): SeedDish => {
    const extras = o.extras ?? [];
    return {
      id,
      name,
      about,
      prepMinutes,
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
const snack = make(['snack']);

const TIFFIN = ['sambar', 'coconut-chutney', 'tomato-chutney', 'allam-chutney', 'palli-chutney'];

export const dishes: readonly SeedDish[] = [
  base('rice', 'Rice', 'Plain steamed rice', 20, {
    extras: ['rasam', 'curd', 'avakaya', 'appadam', 'kandi-podi'],
    selected: 0,
  }),
  base('roti', 'Roti', 'Whole wheat flatbread', 20, {
    allergens: ['gluten'],
    extras: ['curd', 'raita', 'avakaya'],
    selected: 0,
  }),

  breakfast('idli', 'Idli', 'Steamed rice cakes', 20, {
    extras: [...TIFFIN, 'karam-podi'],
    selected: 2,
  }),
  breakfast('rava-idli', 'Rava idli', 'Steamed semolina cakes', 25, {
    allergens: ['gluten', 'dairy', 'tree_nut'],
    extras: ['coconut-chutney', 'sambar', 'tomato-chutney'],
  }),
  breakfast('masala-dosa', 'Masala dosa', 'Crisp dosa with potato', 25, {
    extras: TIFFIN,
    selected: 2,
  }),
  breakfast('plain-dosa', 'Plain dosa', 'Thin rice and lentil crepe', 15, {
    extras: ['coconut-chutney', 'tomato-chutney', 'palli-chutney', 'sambar', 'karam-podi'],
  }),
  breakfast('rava-dosa', 'Rava dosa', 'Lacy semolina dosa', 20, {
    allergens: ['gluten'],
    extras: ['coconut-chutney', 'sambar', 'allam-chutney'],
  }),
  breakfast('egg-dosa', 'Egg dosa', 'Dosa with egg spread on top', 15, {
    diet: 'egg',
    allergens: ['egg'],
    extras: ['palli-chutney', 'tomato-chutney', 'karam-podi'],
  }),
  breakfast('pesarattu', 'Pesarattu', 'Green gram dosa', 20, {
    extras: ['allam-chutney', 'coconut-chutney', 'tomato-chutney'],
  }),
  breakfast('uttapam', 'Uttapam', 'Thick dosa with onion', 20, { extras: TIFFIN, selected: 2 }),
  breakfast('dibba-rotti', 'Dibba rotti', 'Thick, crisp-edged rice cake', 30, {
    extras: ['allam-chutney', 'coconut-chutney', 'avakaya'],
  }),
  breakfast('garelu', 'Garelu', 'Crisp urad dal vada', 30, {
    extras: ['allam-chutney', 'coconut-chutney', 'sambar'],
  }),
  breakfast('mysore-bonda', 'Mysore bonda', 'Soft fried dumplings', 25, {
    allergens: ['gluten', 'dairy'],
    extras: ['palli-chutney', 'allam-chutney', 'coconut-chutney'],
  }),
  breakfast('upma', 'Upma', 'Savoury semolina', 20, {
    allergens: ['gluten', 'tree_nut'],
    extras: ['coconut-chutney', 'allam-chutney', 'palli-chutney', 'avakaya'],
  }),
  breakfast('semiya-upma', 'Semiya upma', 'Vermicelli with vegetables', 20, {
    allergens: ['gluten', 'tree_nut'],
    extras: ['coconut-chutney', 'tomato-chutney'],
  }),
  breakfast('ven-pongal', 'Ven pongal', 'Soft rice and moong dal', 30, {
    allergens: ['dairy', 'tree_nut'],
    extras: ['sambar', 'coconut-chutney', 'palli-chutney'],
    selected: 2,
  }),
  breakfast('poha', 'Poha', 'Flattened rice with peanuts', 15, {
    allergens: ['peanut'],
    extras: ['curd', 'avakaya'],
    selected: 0,
  }),
  breakfast('puri', 'Puri', 'Fried puffed bread', 35, {
    allergens: ['gluten'],
    extras: ['potato-bhaji', 'curd'],
  }),
  breakfast('aloo-paratha', 'Aloo paratha', 'Potato-stuffed flatbread', 30, {
    allergens: ['gluten', 'dairy'],
    extras: ['curd', 'avakaya', 'mint-chutney'],
    selected: 2,
  }),
  breakfast('gobi-paratha', 'Gobi paratha', 'Cauliflower-stuffed flatbread', 35, {
    allergens: ['gluten', 'dairy'],
    extras: ['curd', 'avakaya'],
    selected: 2,
  }),
  breakfast('methi-thepla', 'Methi thepla', 'Fenugreek flatbread', 25, {
    allergens: ['gluten', 'dairy'],
    extras: ['curd', 'avakaya'],
  }),
  breakfast('besan-chilla', 'Besan chilla', 'Gram flour pancake', 15, {
    extras: ['mint-chutney', 'tomato-chutney', 'curd'],
  }),
  breakfast('sabudana-khichdi', 'Sabudana khichdi', 'Tapioca pearls with peanuts', 25, {
    allergens: ['peanut'],
    extras: ['curd'],
  }),
  breakfast('bread-omelette', 'Bread omelette', 'Egg cooked onto toast', 10, {
    diet: 'egg',
    allergens: ['egg', 'gluten', 'dairy'],
    extras: ['mint-chutney', 'tomato-chutney'],
    selected: 0,
  }),
  breakfast('ragi-java', 'Ragi java', 'Finger millet porridge with buttermilk', 15, {
    allergens: ['dairy'],
    extras: ['avakaya'],
    selected: 0,
  }),

  oneDish('veg-biryani', 'Veg biryani', 'Layered rice with vegetables', 50, {
    allergens: ['dairy', 'tree_nut'],
    extras: ['raita', 'mirchi-salan', 'curd'],
  }),
  oneDish('egg-biryani', 'Egg biryani', 'Layered rice with eggs', 50, {
    diet: 'egg',
    allergens: ['egg', 'dairy', 'tree_nut'],
    extras: ['raita', 'mirchi-salan'],
  }),
  oneDish('chicken-biryani', 'Chicken biryani', 'Layered rice with chicken', 75, {
    diet: 'nonveg',
    allergens: ['dairy', 'tree_nut'],
    extras: ['raita', 'mirchi-salan'],
    selected: 2,
  }),
  oneDish('veg-pulao', 'Veg pulao', 'Lightly spiced rice', 30, {
    allergens: ['dairy', 'tree_nut'],
    extras: ['raita', 'curd'],
  }),
  oneDish('pulihora', 'Pulihora', 'Tamarind rice', 25, {
    allergens: ['peanut', 'sesame'],
    extras: ['curd', 'appadam'],
  }),
  oneDish('lemon-rice', 'Lemon rice', 'Rice with lemon and peanuts', 20, {
    allergens: ['peanut'],
    extras: ['curd', 'appadam'],
  }),
  oneDish('tomato-rice', 'Tomato rice', 'Rice cooked with tomato', 25, {
    extras: ['raita', 'curd', 'appadam'],
  }),
  oneDish('curd-rice', 'Curd rice', 'Cool, tempered curd rice', 15, {
    allergens: ['dairy'],
    extras: ['avakaya', 'appadam'],
  }),
  oneDish('bisi-bele-bath', 'Bisi bele bath', 'Rice, dal and vegetables', 45, {
    allergens: ['dairy', 'tree_nut'],
    extras: ['appadam', 'raita'],
  }),
  oneDish('khichdi', 'Khichdi', 'Soft rice and dal', 25, {
    allergens: ['dairy'],
    extras: ['curd', 'avakaya', 'appadam'],
  }),
  oneDish('egg-fried-rice', 'Egg fried rice', 'Wok-tossed rice with egg', 20, {
    diet: 'egg',
    allergens: ['egg', 'soy', 'gluten'],
  }),

  snack('samosa', 'Samosa', 'Fried pastry with potato', 45, {
    allergens: ['gluten'],
    extras: ['mint-chutney', 'tamarind-chutney'],
  }),
  snack('mirchi-bajji', 'Mirchi bajji', 'Batter-fried chillies', 25, {
    allergens: ['sesame'],
    extras: ['coconut-chutney', 'palli-chutney'],
    selected: 0,
  }),
  snack('punugulu', 'Punugulu', 'Fried batter bites', 20, {
    allergens: ['gluten'],
    extras: ['palli-chutney', 'allam-chutney', 'coconut-chutney'],
  }),
  snack('onion-pakoda', 'Onion pakoda', 'Crisp onion fritters', 20, {
    extras: ['mint-chutney', 'tomato-chutney'],
    selected: 0,
  }),
  snack('dhokla', 'Dhokla', 'Steamed gram flour cake', 30, {
    allergens: ['dairy'],
    extras: ['mint-chutney', 'tamarind-chutney'],
  }),
  snack('vada-pav', 'Vada pav', 'Potato fritter in a bun', 30, {
    allergens: ['gluten', 'peanut'],
    extras: ['mint-chutney', 'tamarind-chutney'],
  }),
  snack('bhel-puri', 'Bhel puri', 'Puffed rice with chutneys', 10, {
    allergens: ['gluten', 'peanut'],
  }),
  snack('murukku', 'Murukku', 'Crunchy rice spirals', 40, { allergens: ['sesame', 'dairy'] }),
  snack('chana-sundal', 'Chana sundal', 'Chickpeas with coconut', 15),
  snack('sprouts-salad', 'Sprouts salad', 'Moong sprouts with lemon', 10),
  snack('masala-corn', 'Masala corn', 'Buttered sweet corn', 10, { allergens: ['dairy'] }),
  snack('boiled-peanuts', 'Boiled peanuts', 'Peanuts boiled with salt', 25, { allergens: ['peanut'] }),
  snack('roasted-makhana', 'Roasted makhana', 'Fox nuts roasted in ghee', 10, { allergens: ['dairy'] }),
  snack('fruit-bowl', 'Fruit bowl', 'Cut seasonal fruit', 5),
  snack('egg-puff', 'Egg puff', 'Flaky pastry with egg', 40, {
    diet: 'egg',
    allergens: ['egg', 'gluten', 'dairy'],
  }),
];
