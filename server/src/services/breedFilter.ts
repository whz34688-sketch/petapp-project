type BreedLike = {
  type: string;
  popularityLevel: string;
  priceMin: number;
  priceMax: number;
  size: string;
  filterColors?: string[];
  traits?: string[];
  exerciseLevel: string;
  affectionLevel: string;
  goodForBeginner: boolean;
};

export type BreedFilters = {
  budgetMin?: number | string | null;
  budgetMax?: number | string | null;
  sizes?: string[];
  colors?: string[];
  traits?: string[];
  exerciseLevels?: string[];
  affectionLevels?: string[];
  beginnerFlags?: boolean[];
};

const POPULARITY_SCORE: Record<string, number> = {
  高: 3,
  中: 2,
  低: 1,
};

function toNumber(value: unknown) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function overlap(minA: number, maxA: number, minB: number, maxB: number) {
  return maxA >= minB && minA <= maxB;
}

function matchBudget(item: BreedLike, budgetMin: number | null, budgetMax: number | null) {
  if (budgetMin === null && budgetMax === null) return true;
  const itemMin = Number(item.priceMin);
  const itemMax = Number(item.priceMax);
  const min = budgetMin === null ? itemMin : budgetMin;
  const max = budgetMax === null ? itemMax : budgetMax;
  return overlap(itemMin, itemMax, min, max);
}

function arrayIntersects(base: string[] | undefined, selected: string[]) {
  if (!Array.isArray(selected) || selected.length === 0) return true;
  if (!Array.isArray(base) || base.length === 0) return false;
  return selected.some((value) => base.includes(value));
}

function valueInList(value: string, selected: string[]) {
  if (!Array.isArray(selected) || selected.length === 0) return true;
  return selected.includes(value);
}

function matchBeginner(item: BreedLike, selectedFlags: boolean[]) {
  if (!Array.isArray(selectedFlags) || selectedFlags.length === 0) return true;
  return selectedFlags.includes(Boolean(item.goodForBeginner));
}

export function normalizeFilters(filters: BreedFilters = {}) {
  return {
    budgetMin: toNumber(filters.budgetMin),
    budgetMax: toNumber(filters.budgetMax),
    sizes: Array.isArray(filters.sizes) ? filters.sizes : [],
    colors: Array.isArray(filters.colors) ? filters.colors : [],
    traits: Array.isArray(filters.traits) ? filters.traits : [],
    exerciseLevels: Array.isArray(filters.exerciseLevels) ? filters.exerciseLevels : [],
    affectionLevels: Array.isArray(filters.affectionLevels) ? filters.affectionLevels : [],
    beginnerFlags: Array.isArray(filters.beginnerFlags) ? filters.beginnerFlags : [],
  };
}

function isStrictMatch(item: BreedLike, filters: ReturnType<typeof normalizeFilters>) {
  return (
    matchBudget(item, filters.budgetMin, filters.budgetMax) &&
    arrayIntersects(item.filterColors ?? [], filters.colors) &&
    arrayIntersects(item.traits ?? [], filters.traits) &&
    valueInList(item.size, filters.sizes) &&
    valueInList(item.exerciseLevel, filters.exerciseLevels) &&
    valueInList(item.affectionLevel, filters.affectionLevels) &&
    matchBeginner(item, filters.beginnerFlags)
  );
}

function scoreItem(item: BreedLike, filters: ReturnType<typeof normalizeFilters>) {
  let score = POPULARITY_SCORE[item.popularityLevel] ?? 0;
  if (matchBudget(item, filters.budgetMin, filters.budgetMax)) score += 2;
  if (arrayIntersects(item.filterColors ?? [], filters.colors)) score += 1;
  if (arrayIntersects(item.traits ?? [], filters.traits)) score += 2;
  if (valueInList(item.size, filters.sizes)) score += 1;
  if (valueInList(item.exerciseLevel, filters.exerciseLevels)) score += 1;
  if (valueInList(item.affectionLevel, filters.affectionLevels)) score += 1;
  if (matchBeginner(item, filters.beginnerFlags)) score += 1;
  return score;
}

export function getPopularSorted<T extends BreedLike>(list: T[]) {
  return [...list].sort((a, b) => {
    const diff =
      (POPULARITY_SCORE[b.popularityLevel] ?? 0) -
      (POPULARITY_SCORE[a.popularityLevel] ?? 0);
    if (diff !== 0) return diff;
    return Number(a.priceMin || 0) - Number(b.priceMin || 0);
  });
}

export function runFilter<T extends BreedLike>(
  allBreeds: T[],
  type: "cat" | "dog",
  rawFilters: BreedFilters,
) {
  const filters = normalizeFilters(rawFilters);
  const base = allBreeds.filter((item) => item.type === type);
  const strict = base.filter((item) => isStrictMatch(item, filters));

  if (strict.length > 0) {
    return { list: getPopularSorted(strict), relaxed: false, filters };
  }

  const scored = base
    .map((item) => ({ item, score: scoreItem(item, filters) }))
    .sort((a, b) => b.score - a.score)
    .map((result) => result.item);

  return {
    list: scored.slice(0, 12),
    relaxed: true,
    filters,
  };
}
