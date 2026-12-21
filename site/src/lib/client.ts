// Browser-only helpers. Favourites are stored on this device only (localStorage).
const FAV_KEY = 'mlk:favoritter:v1';

export function getFavs(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function setFavs(list: string[]): void {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify([...new Set(list)]));
  } catch {
    /* private mode or storage full: favourites simply won't persist */
  }
  document.dispatchEvent(new CustomEvent('favs-changed'));
}

export function isFav(slug: string): boolean {
  return getFavs().includes(slug);
}

export function toggleFav(slug: string): boolean {
  const favs = getFavs();
  const on = !favs.includes(slug);
  setFavs(on ? [...favs, slug] : favs.filter((s) => s !== slug));
  return on;
}

export function initFavMarks(): void {
  const apply = () => {
    const favs = new Set(getFavs());
    document.querySelectorAll<HTMLElement>('[data-card-slug]').forEach((el) => {
      el.classList.toggle('is-fav', favs.has(el.dataset.cardSlug!));
    });
  };
  apply();
  document.addEventListener('favs-changed', apply);
  window.addEventListener('storage', apply);
}

/**
 * Normalise for forgiving Danish search: lower case, strip accents (é→e) but keep æ/ø/å,
 * and also accept the common ASCII spellings ae/oe/aa.
 */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/æ/g, '\u0001').replace(/ø/g, '\u0002').replace(/å/g, '\u0003')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0001/g, 'æ').replace(/\u0002/g, 'ø').replace(/\u0003/g, 'å')
    .replace(/ae/g, 'æ').replace(/oe/g, 'ø').replace(/aa/g, 'å')
    .replace(/[^a-z0-9æøå]+/g, ' ')
    .trim();
}

/** Format a scaled quantity in Danish style: decimal comma, common fractions. */
export function formatQty(v: number): string {
  if (!isFinite(v) || v <= 0) return '';
  const whole = Math.floor(v + 1e-9);
  const frac = v - whole;
  const fracs: [number, string][] = [[0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾']];
  if (v < 20) {
    if (frac < 0.04) return String(whole);
    for (const [f, sym] of fracs) if (Math.abs(frac - f) < 0.04) return whole ? `${whole}${sym}` : sym;
  }
  const rounded = v >= 100 ? Math.round(v / 5) * 5 : v >= 20 ? Math.round(v) : Math.round(v * 10) / 10;
  return String(rounded).replace('.', ',');
}
