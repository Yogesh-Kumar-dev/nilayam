import type { SyncDb } from '@/shared/db/types';

import { MEAL_TYPES } from './constants';
import { mealLabels } from './labels';
import { keyOf } from './preferences';
import { getEveryCard, getEverySide, type MealCard } from './queries';

export type Listed = { card: MealCard; side: boolean; where: string[] };

/** The whole catalogue, each dish once, with the meals it is for. */
export function getCatalogue(db: SyncDb): Listed[] {
  const all = new Map<string, Listed>();
  const add = (card: MealCard, side: boolean, where: string) => {
    const listed = all.get(keyOf(card));
    if (listed) listed.where.push(where);
    else all.set(keyOf(card), { card, side, where: [where] });
  };
  for (const meal of MEAL_TYPES) {
    for (const card of getEveryCard(db, meal)) add(card, false, mealLabels[meal]);
  }
  for (const card of getEverySide(db)) add(card, true, 'Sides');
  return [...all.values()];
}

/**
 * Telugu names are spelt many ways in English, so the ones that sound alike are made
 * the same: idly and idli, dosha and dosa, poori and puri, vada and wada.
 */
const fold = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()
    .replace(/([bdgjklmnprstvwz])h/g, '$1')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/y/g, 'i')
    // Kaya and kai, as in anapakaya and anapakai.
    .replace(/aia\b/g, 'ai')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/([a-z])\1+/g, '$1');

/** Shorter than this, the middle of a word matches too much: "egg" is in "veg". */
const ENOUGH = 4;

/** How well it fits, with 0 the best, or null when it doesn't. */
function rank({ card }: Listed, typed: string): number | null {
  const names = [card.name, card.other].map(fold);
  // A whole word first, so "dosa" gives the dosas before dosakaya.
  if (names.some((n) => ` ${n} `.includes(` ${typed} `))) return 0;
  if (names.some((n) => n.startsWith(typed))) return 1;

  const words = typed.split(' ');
  // An id often has another name for it, such as rasam for chaaru.
  const named = [...names, fold(card.id)];
  const startsIn = (texts: string[], word: string) =>
    texts.some((t) => ` ${t}`.includes(` ${word}`));
  if (words.every((w) => startsIn(named, w))) return 2;

  const joined = named.map((n) => n.replaceAll(' ', ''));
  const inside = (word: string) =>
    startsIn(named, word) || (word.length >= ENOUGH && joined.some((n) => n.includes(word)));
  if (words.every(inside)) return 3;

  // What is written under the name, so "brinjal" finds vankaya.
  const about = [fold(card.about)];
  return words.every((w) => inside(w) || startsIn(about, w)) ? 4 : null;
}

/** What was typed, in either language, with the closest names first. */
export function searchDishes(catalogue: readonly Listed[], query: string): Listed[] {
  const typed = fold(query);
  if (!typed) return [];
  return catalogue
    .flatMap((listed) => {
      const at = rank(listed, typed);
      return at === null ? [] : [{ listed, at }];
    })
    .sort((a, b) => a.at - b.at)
    .map((r) => r.listed);
}
