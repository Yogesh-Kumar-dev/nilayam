import type { Allergen, Diet } from '../constants';

export type SeedPairing = {
  id: string;
  name: string;
  about: string;
  diet: Diet;
  allergens: readonly Allergen[];
};

/** Which base a curry starts with on its card. Every curry allows both. */
export type SeedCurry = SeedPairing & { startsWith: 'rice' | 'roti' | 'both' };

const side = (
  id: string,
  name: string,
  about: string,
  allergens: readonly Allergen[] = [],
): SeedPairing => ({ id, name, about, diet: 'veg', allergens });

const curry = (
  id: string,
  name: string,
  about: string,
  startsWith: SeedCurry['startsWith'],
  allergens: readonly Allergen[] = [],
  diet: Diet = 'veg',
): SeedCurry => ({ id, name, about, startsWith, allergens, diet });

export const sides: readonly SeedPairing[] = [
  side('coconut-chutney', 'Coconut chutney', 'Fresh coconut with roasted gram'),
  side('tomato-chutney', 'Tomato chutney', 'Tangy cooked tomato'),
  side('allam-chutney', 'Allam chutney', 'Sweet and hot ginger'),
  side('palli-chutney', 'Palli chutney', 'Roasted groundnut', ['peanut']),
  side('bombay-chutney', 'Bombay chutney', 'Gram flour cooked with onion'),
  side('mint-chutney', 'Mint chutney', 'Mint and coriander'),
  side('tamarind-chutney', 'Tamarind chutney', 'Sweet and sour tamarind'),
  side('kandi-podi', 'Kandi podi', 'Roasted lentil powder'),
  side('karam-podi', 'Karam podi', 'Spicy chilli and garlic powder'),
  side('potato-bhaji', 'Potato bhaji', 'Soft spiced potato'),
  side('rasam', 'Chaaru', 'Rasam, thin with pepper and tamarind'),
  side('curd', 'Curd', 'Plain set curd', ['dairy']),
  side('raita', 'Raita', 'Curd with onion', ['dairy']),
  side('mirchi-salan', 'Mirchi salan', 'Green chilli in peanut gravy', ['peanut', 'sesame']),
  side('avakaya', 'Pickle', 'Avakaya, gongura or any other', ['sesame']),
  side('appadam', 'Appadam', 'Crisp fried papad'),
  side('vadiyalu', 'Vadiyalu', 'Sun-dried and fried crisp'),
];

export const curries: readonly SeedCurry[] = [
  // Dals and gravies
  curry('sambar', 'Sambar', 'Toor dal with vegetables', 'rice'),
  curry('mudda-pappu', 'Mudda pappu', 'Thick plain toor dal with ghee', 'rice', ['dairy']),
  curry('tomato-pappu', 'Tomato pappu', 'Andhra dal with tomato', 'rice'),
  curry('dosakaya-pappu', 'Dosakaya pappu', 'Dal with yellow cucumber', 'rice'),
  curry('gongura-pappu', 'Gongura pappu', 'Dal with sour sorrel leaves', 'rice'),
  curry('palakura-pappu', 'Palakura pappu', 'Dal with spinach', 'rice'),
  curry('dal-tadka', 'Dal tadka', 'Tempered yellow dal', 'both', ['dairy']),
  curry('dal-makhani', 'Dal makhani', 'Slow-cooked black dal', 'roti', ['dairy']),
  curry('majjiga-pulusu', 'Majjiga pulusu', 'Spiced buttermilk stew', 'rice', ['dairy']),
  curry('kadhi-pakora', 'Kadhi pakora', 'Curd gravy with fritters', 'rice', ['dairy']),
  // Andhra vegetables
  curry('gutti-vankaya', 'Gutti vankaya', 'Stuffed brinjal curry', 'rice', ['peanut', 'sesame']),
  curry('vankaya-kura', 'Vankaya kura', 'Everyday brinjal curry', 'rice'),
  curry('chikkudikaya-kura', 'Chikkudikaya kura', 'Broad beans with onion', 'rice'),
  curry('bendakaya-fry', 'Bendakaya fry', 'Dry-fried okra', 'rice', ['peanut']),
  curry('dondakaya-fry', 'Dondakaya fry', 'Crisp ivy gourd', 'rice'),
  curry('potato-curry', 'Potato curry', 'Potato with onion and tomato', 'both'),
  curry('aloo-vepudu', 'Aloo vepudu', 'Spicy potato fry', 'rice'),
  curry('carrot-curry', 'Carrot curry', 'Soft-cooked with onion', 'both'),
  curry('beerakaya-curry', 'Beerakaya curry', 'Light ridge gourd curry', 'both'),
  curry('cabbage-poriyal', 'Cabbage poriyal', 'Stir-fried with coconut', 'both'),
  curry('beans-poriyal', 'Beans poriyal', 'Green beans with coconut', 'both'),
  curry('tomato-curry', 'Tomato curry', 'Quick onion and tomato', 'both'),
  curry('meal-maker-curry', 'Meal maker curry', 'Round soya balls in masala gravy', 'both', [
    'soy',
  ]),
  curry('tomato-meal-maker', 'Tomato meal maker', 'Round soya balls with tomato', 'both', ['soy']),
  curry('soya-chunks-curry', 'Soya chunks curry', 'Fine, powdery soya with masala', 'both', [
    'soy',
  ]),
  curry('tomato-soya-chunks', 'Tomato soya chunks', 'Fine, powdery soya with tomato', 'both', [
    'soy',
  ]),
  // North Indian vegetables
  curry('palak-paneer', 'Palak paneer', 'Paneer in spinach gravy', 'roti', ['dairy']),
  curry('paneer-butter-masala', 'Paneer butter masala', 'Paneer in creamy tomato', 'roti', [
    'dairy',
    'tree_nut',
  ]),
  curry('rajma', 'Rajma', 'Kidney bean curry', 'rice'),
  curry('chole', 'Chole', 'Spiced chickpeas', 'roti'),
  curry('aloo-gobi', 'Aloo gobi', 'Potato and cauliflower', 'roti'),
  curry('veg-kurma', 'Veg kurma', 'Vegetables in coconut gravy', 'roti', ['tree_nut']),
  curry('baingan-bharta', 'Baingan bharta', 'Smoky mashed brinjal', 'roti'),
  // Egg, meat and fish
  curry('kodiguddu-pulusu', 'Egg pulusu', 'Eggs in tamarind gravy', 'rice', ['egg'], 'egg'),
  curry('egg-kura', 'Egg kura', 'Boiled eggs in onion gravy', 'both', ['egg'], 'egg'),
  curry('egg-bhurji', 'Egg porattu', 'Scrambled egg with onion', 'both', ['egg'], 'egg'),
  curry('egg-omelette', 'Egg omelette', 'With onion and green chilli', 'rice', ['egg'], 'egg'),
  curry('kodi-kura', 'Chicken curry', 'Andhra style, with gravy', 'both', ['dairy'], 'nonveg'),
  curry('chicken-fry', 'Chicken fry', 'Dry and spicy', 'rice', [], 'nonveg'),
  curry('gongura-chicken', 'Gongura chicken', 'Chicken with sorrel leaves', 'rice', [], 'nonveg'),
  curry('mutton-curry', 'Mutton curry', 'Slow-cooked mutton', 'both', ['dairy'], 'nonveg'),
  curry('chepala-pulusu', 'Chepala pulusu', 'Fish in tamarind gravy', 'rice', ['fish'], 'nonveg'),
  curry('royyala-iguru', 'Royyala iguru', 'Thick prawn masala', 'rice', ['shellfish'], 'nonveg'),
];
