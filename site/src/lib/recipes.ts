import fs from 'node:fs';
import path from 'node:path';

export interface Ingredient {
  quantity?: string | null;
  value?: number | null;
  value_max?: number | null;
  unit?: string | null;
  name: string;
  note?: string | null;
  scalable?: boolean;
}
export interface IngredientGroup { title?: string | null; items: Ingredient[] }
export interface Step { group?: string | null; text: string }
export interface Recipe {
  id: string;
  slug: string;
  title: string;
  original_title?: string | null;
  source_language?: string | null;
  summary?: string | null;
  category: string;
  tags: string[];
  servings?: { amount: number; max?: number | null; label: string } | null;
  times?: { prep_minutes?: number | null; cook_minutes?: number | null; total_minutes?: number | null; note?: string | null } | null;
  oven?: { celsius: number; mode?: string | null } | null;
  ingredient_groups: IngredientGroup[];
  steps: Step[];
  notes?: string[];
  source?: { name?: string | null; url?: string | null; kind?: string | null } | null;
  status: 'VERIFIED';
  cup_standard?: 'us_cup' | 'unspecified';
  scaling?: 'off';
  reference_only?: boolean;
  provenance: Provenance;
  inspiration_note?: string | null;
  supplement_note?: string | null;
  is_synthetic_fixture?: boolean;
}
export type Provenance = 'ORIGINAL_SAVED_RECIPE' | 'RECOVERED_ORIGINAL_RECIPE' | 'CURATED_INSPIRATION_RECIPE';

/** Unobtrusive Danish wording for where a recipe comes from. */
export const PROVENANCE_LABEL: Record<Provenance, string> = {
  ORIGINAL_SAVED_RECIPE: 'Din gemte opskrift',
  RECOVERED_ORIGINAL_RECIPE: 'Genfundet opskrift',
  CURATED_INSPIRATION_RECIPE: 'Inspireret af et af dine gemte billeder',
};
export const PROVENANCE_SHORT: Record<Provenance, string> = {
  ORIGINAL_SAVED_RECIPE: 'Din gemte',
  RECOVERED_ORIGINAL_RECIPE: 'Genfundet',
  CURATED_INSPIRATION_RECIPE: 'Inspiration',
};
export function fromSavedImages(): Recipe[] {
  return allRecipes().filter((r) => r.provenance !== 'ORIGINAL_SAVED_RECIPE');
}

const ROOT = process.cwd();
const REAL = path.join(ROOT, 'data', 'recipes.json');
const FIXTURE = path.join(ROOT, 'fixtures', 'recipes.synthetic.json');

let cache: Recipe[] | null = null;

/** Real curated export when present, otherwise clearly marked synthetic fixtures. */
export function dataSource(): 'real' | 'fixture' {
  if (process.env.MLK_DATA === 'fixtures') return 'fixture';
  return fs.existsSync(REAL) ? 'real' : 'fixture';
}

export function allRecipes(): Recipe[] {
  if (cache) return cache;
  const file = dataSource() === 'real' ? REAL : FIXTURE;
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  const list: Recipe[] = Array.isArray(parsed) ? parsed : parsed.recipes;
  cache = list
    .filter((r) => r.status === 'VERIFIED')
    .sort((a, b) => a.title.localeCompare(b.title, 'da'));
  return cache;
}

export function usesFixtures(): boolean {
  return allRecipes().some((r) => r.is_synthetic_fixture);
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Preferred order for categories that exist; anything else follows alphabetically. */
const CATEGORY_ORDER = ['Aftensmad', 'Frokost og let mad', 'Supper', 'Salater', 'Tilbehør', 'Saucer og dressinger',
  'Brød og boller', 'Morgenmad', 'Kager', 'Småkager og konfekt', 'Desserter', 'Jul og højtider', 'Snacks og tapas',
  'Drikkevarer', 'Syltning og konserves'];

export interface Category { name: string; slug: string; count: number; recipes: Recipe[] }

export function categories(): Category[] {
  const map = new Map<string, Recipe[]>();
  for (const r of allRecipes()) {
    if (!map.has(r.category)) map.set(r.category, []);
    map.get(r.category)!.push(r);
  }
  return [...map.entries()]
    .map(([name, recipes]) => ({ name, slug: slugify(name), count: recipes.length, recipes }))
    .sort((a, b) => {
      // Her own saving patterns first (Patch 01): categories with 10+ recipes by count, then the fixed order.
      const key = (c: Category) => (c.count >= 10 ? -c.count : 1000 + (CATEGORY_ORDER.indexOf(c.name) + 1 || 99));
      return key(a) - key(b) || a.name.localeCompare(b.name, 'da');
    });
}

export function christmasRecipes(): Recipe[] {
  return allRecipes().filter((r) => r.category === 'Jul og højtider' || r.tags.some((t) => /^jul/i.test(t)));
}

/** Short factual label that tells same-title variants apart. */
const KIND_DA: Record<string, string> = { website: 'fra en madside', social: 'fra sociale medier', cookbook: 'fra en kogebog',
  magazine: 'fra et blad', newspaper: 'fra en avis', handwritten: 'håndskrevet', packaging: 'fra en emballage', tv: 'fra tv' };
export function sourceLabel(r: Recipe): string | null {
  if (r.source?.name) return r.source.name;
  return r.source?.kind ? KIND_DA[r.source.kind] ?? null : null;
}
export function hasSameTitle(r: Recipe): boolean {
  return allRecipes().filter((x) => x.title.toLowerCase() === r.title.toLowerCase()).length > 1;
}

export function formatMinutes(m?: number | null): string | null {
  if (!m) return null;
  if (m < 60) return `${m} min.`;
  const h = Math.floor(m / 60), rest = m % 60;
  const hs = h === 1 ? '1 time' : `${h} timer`;
  return rest ? `${hs} ${rest} min.` : hs;
}

export function ingredientCount(r: Recipe): number {
  return r.ingredient_groups.reduce((n, g) => n + g.items.length, 0);
}

/** Compact index for client-side search and favourites. Only public fields. */
export function searchIndex() {
  return allRecipes().map((r) => ({
    s: r.slug,
    t: r.title,
    c: r.category,
    g: r.tags,
    i: r.ingredient_groups.flatMap((g) => g.items.map((it) => it.name)),
    m: r.times?.total_minutes ?? null,
  }));
}

export function url(p: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${p.replace(/^\//, '')}`;
}
