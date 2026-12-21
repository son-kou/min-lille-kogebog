// Openly licensed, self-hosted photos (see src/data/images.json and the "Billeder" page) and their use rules.
// Dish photos are illustrative of the dish type, never presented as her own photo or the exact result.
import data from '../data/images.json';
import type { Recipe } from './recipes';

export interface SiteImage {
  id: string; file: string; width: number; height: number; alt: string;
  role: 'hero' | 'category' | 'dish'; category?: string; recipes?: string[];
  title: string; creator: string | null; creator_url: string | null; license: string; license_version: string | null;
  license_url: string | null; source_url: string | null; source: string; modified: string;
}
export const images: SiteImage[] = (data as { images: SiteImage[] }).images;
export const SIZES = [480, 960, 1440];

export function heroImage(): SiteImage | undefined { return images.find((i) => i.role === 'hero'); }
export function categoryImage(name: string): SiteImage | undefined {
  return images.find((i) => i.role === 'category' && i.category === name);
}
/** Only explicit, manually verified recipe associations (by slug) — never title pattern matching. */
export function recipeImage(r: Recipe): SiteImage | undefined {
  return images.find((i) => i.recipes?.includes(r.slug));
}
export function licenseLabel(i: SiteImage): string {
  const v = i.license_version ? ` ${i.license_version}` : '';
  return ({ cc0: 'CC0', pdm: 'Public domain', by: `CC BY${v}`, 'by-sa': `CC BY-SA${v}` } as Record<string, string>)[i.license] ?? i.license;
}
