import type { Allergen, Diet } from '../constants';

export type SeedPairing = {
  id: string;
  name: string;
  about: string;
  prepMinutes: number;
  diet: Diet;
  allergens: readonly Allergen[];
};

/** Which base a curry starts with on its card. Every curry allows both. */
export type SeedCurry = SeedPairing & { startsWith: 'rice' | 'roti' | 'both' };

const side = (
  id: string,
  name: string,
  about: string,
  prepMinutes: number,
  allergens: readonly Allergen[] = [],
): SeedPairing => ({ id, name, about, prepMinutes, diet: 'veg', allergens });

const curry = (
  id: string,
  name: string,
  about: string,
  prepMinutes: number,
  startsWith: SeedCurry['startsWith'],
  allergens: readonly Allergen[] = [],
  diet: Diet = 'veg',
): SeedCurry => ({ id, name, about, prepMinutes, startsWith, allergens, diet });

export const sides: readonly SeedPairing[] = [
  side('coconut-chutney', 'Coconut chutney', 'Fresh coconut with roasted gram', 10),
  side('tomato-chutney', 'Tomato chutney', 'Tangy cooked tomato', 15),
  side('allam-chutney', 'Allam chutney', 'Sweet and hot ginger', 15),
  side('palli-chutney', 'Palli chutney', 'Roasted groundnut', 10, ['peanut']),
  side('mint-chutney', 'Mint chutney', 'Mint and coriander', 5),
  side('tamarind-chutney', 'Tamarind chutney', 'Sweet and sour tamarind', 15),
  side('kandi-podi', 'Kandi podi', 'Roasted lentil powder', 15),
  side('karam-podi', 'Karam podi', 'Spicy chilli and garlic powder', 10),
  side('potato-bhaji', 'Potato bhaji', 'Soft spiced potato', 20),
  side('rasam', 'Rasam', 'Thin pepper and tamarind broth', 20),
  side('curd', 'Curd', 'Plain set curd', 1, ['dairy']),
  side('raita', 'Raita', 'Curd with onion', 5, ['dairy']),
  side('mirchi-salan', 'Mirchi salan', 'Green chilli in peanut gravy', 30, ['peanut', 'sesame']),
  side('avakaya', 'Avakaya', 'Mango pickle in sesame oil', 1, ['sesame']),
  side('appadam', 'Appadam', 'Crisp fried papad', 3),
];

export const curries: readonly SeedCurry[] = [
  // Dals and gravies
  curry('sambar', 'Sambar', 'Toor dal with vegetables', 35, 'rice'),
  curry('tomato-pappu', 'Tomato pappu', 'Andhra dal with tomato', 30, 'rice'),
  curry('gongura-pappu', 'Gongura pappu', 'Dal with sour sorrel leaves', 35, 'rice'),
  curry('palakura-pappu', 'Palakura pappu', 'Dal with spinach', 30, 'rice'),
  curry('dal-tadka', 'Dal tadka', 'Tempered yellow dal', 30, 'both', ['dairy']),
  curry('dal-makhani', 'Dal makhani', 'Slow-cooked black dal', 60, 'roti', ['dairy']),
  curry('majjiga-pulusu', 'Majjiga pulusu', 'Spiced buttermilk stew', 25, 'rice', ['dairy']),
  curry('kadhi-pakora', 'Kadhi pakora', 'Curd gravy with fritters', 40, 'rice', ['dairy']),
  // Andhra vegetables
  curry('gutti-vankaya', 'Gutti vankaya', 'Stuffed brinjal curry', 40, 'rice', ['peanut', 'sesame']),
  curry('bendakaya-fry', 'Bendakaya fry', 'Dry-fried okra', 25, 'rice', ['peanut']),
  curry('dondakaya-fry', 'Dondakaya fry', 'Crisp ivy gourd', 30, 'rice'),
  curry('aloo-vepudu', 'Aloo vepudu', 'Spicy potato fry', 25, 'rice'),
  curry('beerakaya-curry', 'Beerakaya curry', 'Light ridge gourd curry', 25, 'both'),
  curry('cabbage-poriyal', 'Cabbage poriyal', 'Stir-fried with coconut', 20, 'both'),
  curry('beans-poriyal', 'Beans poriyal', 'Green beans with coconut', 20, 'both'),
  curry('tomato-curry', 'Tomato curry', 'Quick onion and tomato', 20, 'both'),
  // North Indian vegetables
  curry('palak-paneer', 'Palak paneer', 'Paneer in spinach gravy', 35, 'roti', ['dairy']),
  curry('paneer-butter-masala', 'Paneer butter masala', 'Paneer in creamy tomato', 35, 'roti', ['dairy', 'tree_nut']),
  curry('rajma', 'Rajma', 'Kidney bean curry', 45, 'rice'),
  curry('chole', 'Chole', 'Spiced chickpeas', 45, 'roti'),
  curry('aloo-gobi', 'Aloo gobi', 'Potato and cauliflower', 30, 'roti'),
  curry('veg-kurma', 'Veg kurma', 'Vegetables in coconut gravy', 35, 'roti', ['tree_nut']),
  curry('baingan-bharta', 'Baingan bharta', 'Smoky mashed brinjal', 35, 'roti'),
  // Egg, meat and fish
  curry('kodiguddu-pulusu', 'Kodiguddu pulusu', 'Eggs in tamarind gravy', 30, 'rice', ['egg'], 'egg'),
  curry('egg-bhurji', 'Egg bhurji', 'Spiced scrambled egg', 15, 'roti', ['egg'], 'egg'),
  curry('kodi-kura', 'Kodi kura', 'Andhra chicken curry', 45, 'both', ['dairy'], 'nonveg'),
  curry('gongura-chicken', 'Gongura chicken', 'Chicken with sorrel leaves', 50, 'rice', [], 'nonveg'),
  curry('mutton-curry', 'Mutton curry', 'Slow-cooked mutton', 75, 'both', ['dairy'], 'nonveg'),
  curry('chepala-pulusu', 'Chepala pulusu', 'Fish in tamarind gravy', 40, 'rice', ['fish'], 'nonveg'),
  curry('royyala-iguru', 'Royyala iguru', 'Thick prawn masala', 35, 'rice', ['shellfish'], 'nonveg'),
];
