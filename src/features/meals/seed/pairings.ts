import type { Diet } from '../constants';

export type SeedPairing = {
  id: string;
  name: string;
  about: string;
  diet: Diet;
};

/** Which base a curry starts with on its card. Every curry allows both. */
export type SeedCurry = SeedPairing & { startsWith: 'rice' | 'roti' | 'both' };

const side = (id: string, name: string, about: string): SeedPairing => ({
  id,
  name,
  about,
  diet: 'veg',
});

const curry = (
  id: string,
  name: string,
  about: string,
  startsWith: SeedCurry['startsWith'],
  diet: Diet = 'veg',
): SeedCurry => ({ id, name, about, startsWith, diet });

export const sides: readonly SeedPairing[] = [
  side('coconut-chutney', 'Coconut chutney', 'Fresh coconut with roasted gram'),
  side('tomato-chutney', 'Tomato chutney', 'Tangy cooked tomato'),
  side('allam-chutney', 'Allam chutney', 'Sweet and hot ginger'),
  side('palli-chutney', 'Palli chutney', 'Roasted groundnut'),
  side('bombay-chutney', 'Bombay chutney', 'Gram flour cooked with onion'),
  side('mint-chutney', 'Mint chutney', 'Mint and coriander'),
  side('tamarind-chutney', 'Tamarind chutney', 'Sweet and sour tamarind'),
  side('kandi-podi', 'Kandi podi', 'Roasted lentil powder'),
  side('karam-podi', 'Karam podi', 'Spicy chilli and garlic powder'),
  side('potato-bhaji', 'Potato bhaji', 'Soft spiced potato'),
  side('rasam', 'Chaaru', 'Rasam, thin with pepper and tamarind'),
  side('curd', 'Curd', 'Plain set curd'),
  side('raita', 'Raita', 'Curd with onion'),
  side('mirchi-salan', 'Mirchi salan', 'Green chilli in peanut gravy'),
  side('avakaya', 'Pickle', 'Avakaya, gongura or any other'),
  side('appadam', 'Appadam', 'Crisp fried papad'),
  side('vadiyalu', 'Vadiyalu', 'Sun-dried and fried crisp'),
];

export const curries: readonly SeedCurry[] = [
  // Dals and gravies
  curry('sambar', 'Sambar', 'Toor dal with vegetables', 'rice'),
  curry('mudda-pappu', 'Mudda pappu', 'Thick plain toor dal with ghee', 'rice'),
  curry('tomato-pappu', 'Tomato pappu', 'Andhra dal with tomato', 'rice'),
  curry('dosakaya-pappu', 'Dosakaya pappu', 'Dal with yellow cucumber', 'rice'),
  curry('gongura-pappu', 'Gongura pappu', 'Dal with sour sorrel leaves', 'rice'),
  curry('palakura-pappu', 'Palakura pappu', 'Dal with spinach', 'rice'),
  curry('dal-tadka', 'Dal tadka', 'Tempered yellow dal', 'both'),
  curry('dal-makhani', 'Dal makhani', 'Slow-cooked black dal', 'roti'),
  curry('majjiga-pulusu', 'Majjiga pulusu', 'Spiced buttermilk stew', 'rice'),
  curry('kadhi-pakora', 'Kadhi pakora', 'Curd gravy with fritters', 'rice'),
  // Andhra vegetables
  curry('gutti-vankaya', 'Gutti vankaya', 'Stuffed brinjal curry', 'rice'),
  curry('vankaya-kura', 'Vankaya kura', 'Everyday brinjal curry', 'rice'),
  curry('chikkudikaya-kura', 'Chikkudikaya kura', 'Broad beans with onion', 'rice'),
  curry('bendakaya-fry', 'Bendakaya fry', 'Dry-fried okra', 'rice'),
  curry('dondakaya-fry', 'Dondakaya fry', 'Crisp ivy gourd', 'rice'),
  curry('potato-curry', 'Potato curry', 'Potato with onion and tomato', 'both'),
  curry('aloo-vepudu', 'Aloo vepudu', 'Spicy potato fry', 'rice'),
  curry('carrot-curry', 'Carrot curry', 'Soft-cooked with onion', 'both'),
  curry('beerakaya-curry', 'Beerakaya curry', 'Light ridge gourd curry', 'both'),
  curry('cabbage-poriyal', 'Cabbage fry', 'Stir-fried with coconut', 'both'),
  curry('beans-poriyal', 'Beans fry', 'Green beans with coconut', 'both'),
  curry('tomato-curry', 'Tomato curry', 'Quick onion and tomato', 'both'),
  curry('meal-maker-curry', 'Meal maker curry', 'Round soya balls in masala gravy', 'both'),
  curry('tomato-meal-maker', 'Tomato meal maker', 'Round soya balls with tomato', 'both'),
  curry('soya-chunks-curry', 'Soya chunks curry', 'Fine, powdery soya with masala', 'both'),
  curry('tomato-soya-chunks', 'Tomato soya chunks', 'Fine, powdery soya with tomato', 'both'),
  // North Indian vegetables
  curry('palak-paneer', 'Palak paneer', 'Paneer in spinach gravy', 'roti'),
  curry('paneer-butter-masala', 'Paneer butter masala', 'Paneer in creamy tomato', 'roti'),
  curry('rajma', 'Rajma', 'Kidney bean curry', 'rice'),
  curry('chole', 'Chole', 'Spiced chickpeas', 'roti'),
  curry('aloo-gobi', 'Aloo gobi', 'Potato and cauliflower', 'roti'),
  curry('veg-kurma', 'Veg kurma', 'Vegetables in coconut gravy', 'roti'),
  curry('baingan-bharta', 'Baingan bharta', 'Smoky mashed brinjal', 'roti'),
  // Egg, meat and fish
  curry('kodiguddu-pulusu', 'Egg pulusu', 'Eggs in tamarind gravy', 'rice', 'egg'),
  curry('egg-kura', 'Egg kura', 'Boiled eggs in onion gravy', 'both', 'egg'),
  curry('egg-bhurji', 'Egg porattu', 'Scrambled egg with onion', 'both', 'egg'),
  curry('egg-omelette', 'Egg omelette', 'With onion and green chilli', 'rice', 'egg'),
  curry('kodi-kura', 'Chicken curry', 'Andhra style, with gravy', 'both', 'nonveg'),
  curry('chicken-fry', 'Chicken fry', 'Dry and spicy', 'rice', 'nonveg'),
  curry('gongura-chicken', 'Gongura chicken', 'Chicken with sorrel leaves', 'rice', 'nonveg'),
  curry('mutton-curry', 'Mutton curry', 'Slow-cooked mutton', 'both', 'nonveg'),
  curry('chepala-pulusu', 'Chepala pulusu', 'Fish in tamarind gravy', 'rice', 'nonveg'),
  curry('royyala-iguru', 'Royyala iguru', 'Thick prawn masala', 'rice', 'nonveg'),
];
