// Original two-tone illustrations (project-owned). Shared by the component and the static SVG endpoint.
export const ART: Record<string, string> = {
  apple: `<path d="M32 18c-9-6-22-2-22 12 0 12 9 26 18 26 2 0 3-1 4-1s2 1 4 1c9 0 18-14 18-26 0-14-13-18-22-12Z" fill="#e8b4a0" stroke="#94503e"/>
    <path d="M32 18c0-5 1-9 4-12" stroke="#6b5f54"/><path d="M34 12c4-5 11-5 14-2-4 4-10 5-14 2Z" fill="#a9bf9f" stroke="#4f6247"/>
    <path d="M18 28c1-4 4-6 7-6" stroke="#fff" stroke-width="2" opacity=".7"/>`,
  berries: `<path d="M20 16c4 6 8 10 14 12M34 28c4-6 10-10 16-10" stroke="#4f6247"/>
    <circle cx="22" cy="38" r="8" fill="#c97a6a" stroke="#94503e"/><circle cx="36" cy="44" r="9" fill="#b0605a" stroke="#94503e"/>
    <circle cx="46" cy="32" r="7" fill="#d48b78" stroke="#94503e"/><circle cx="20" cy="36" r="1.4" fill="#fff" stroke="none"/>
    <circle cx="34" cy="41" r="1.6" fill="#fff" stroke="none"/><path d="M44 18c4-4 10-3 12 0-4 3-9 3-12 0Z" fill="#a9bf9f" stroke="#4f6247"/>`,
  cinnamon: `<rect x="10" y="30" width="40" height="9" rx="4.5" transform="rotate(-20 30 34)" fill="#c69466" stroke="#7a5230"/>
    <rect x="14" y="38" width="40" height="9" rx="4.5" transform="rotate(-20 34 42)" fill="#b5835a" stroke="#7a5230"/>
    <path d="M46 14l3 6 6 1-5 4 2 6-6-3-6 3 2-6-5-4 6-1Z" fill="#d4ae71" stroke="#94503e"/><circle cx="46" cy="22" r="1.6" fill="#94503e" stroke="none"/>`,
  vanilla: `<path d="M12 50C26 40 40 26 52 10" stroke="#5e4630" stroke-width="5"/><path d="M12 50C26 40 40 26 52 10" stroke="#8a6a4a" stroke-width="2"/>
    <path d="M34 40c6-2 12 0 16 4-6 2-12 1-16-4ZM40 32c5-4 12-4 16-1-5 4-11 4-16 1Z" fill="#f4e7cd" stroke="#d4ae71"/>`,
  wheat: `<path d="M32 58V14" stroke="#7a5a2a"/>${[18, 26, 34, 42].map((y) => `<path d="M32 ${y + 6}c-6-1-9-5-9-10 6 1 9 4 9 10Zm0 0c6-1 9-5 9-10-6 1-9 4-9 10Z" fill="#e9cf98" stroke="#a87e3a"/>`).join('')}
    <path d="M32 14c-2-3-2-7 0-10 2 3 2 7 0 10Z" fill="#e9cf98" stroke="#a87e3a"/>`,
  bread: `<path d="M10 40c0-12 10-20 22-20s22 8 22 20v6c0 3-2 5-5 5H15c-3 0-5-2-5-5Z" fill="#d9a86c" stroke="#8a5a2a"/>
    <path d="M20 28l4 8M30 24l3 9M40 26l3 8" stroke="#f4e7cd" stroke-width="2.2"/><path d="M10 44h44" stroke="#8a5a2a" opacity=".5"/>`,
  whisk: `<path d="M30 58l4-22" stroke="#6b5f54" stroke-width="3"/>
    <path d="M34 36c-10-6-12-22-2-28 10 6 8 22 2 28Zm0 0c-4-8-3-22 0-28M34 36c4-8 3-22 0-28" fill="#f4ede0" stroke="#7d9274"/>
    <path d="M44 58c-1-14 2-26 6-34 3 0 4 4 2 8-2 6-4 16-4 26" fill="#c69466" stroke="#7a5230"/>`,
  rollingpin: `<rect x="14" y="26" width="36" height="12" rx="6" transform="rotate(-25 32 32)" fill="#d9b48a" stroke="#7a5230"/>
    <path d="M10 46l6-3M48 22l6-3" stroke="#7a5230" stroke-width="4"/><circle cx="18" cy="50" r="2" fill="#f4e7cd" stroke="none"/><circle cx="26" cy="54" r="1.4" fill="#f4e7cd" stroke="none"/>`,
  evergreen: `<path d="M8 58C22 44 34 28 44 6" stroke="#4f6247"/>${[0, 1, 2, 3, 4, 5].map((k) => { const x = 14 + k * 5.4, y = 52 - k * 8; return `<path d="M${x} ${y}l-8-6M${x} ${y}l10-3M${x + 2} ${y - 4}l-7-8M${x + 2} ${y - 4}l9-1" stroke="#7d9274"/>`; }).join('')}
    <circle cx="20" cy="40" r="3.2" fill="#b87561" stroke="#94503e"/><circle cx="34" cy="22" r="2.6" fill="#d4ae71" stroke="none"/>`,
  herbs: `<path d="M24 58V20M40 58V26" stroke="#4f6247"/>${[24, 32, 40, 48].map((y) => `<path d="M24 ${y}c-6 0-9-3-10-7 5 0 9 3 10 7Zm0-2c5-1 8-4 8-8-5 1-8 4-8 8Z" fill="#a9bf9f" stroke="#4f6247"/>`).join('')}
    ${[32, 42, 52].map((y) => `<circle cx="40" cy="${y - 4}" r="4" fill="#c8d6be" stroke="#4f6247"/>`).join('')}`,
  bowl: `<path d="M8 32h48c0 14-11 24-24 24S8 46 8 32Z" fill="#f4ede0" stroke="#7d9274"/>
    <path d="M14 38c8 3 28 3 36 0" stroke="#b87561" stroke-dasharray="2 4"/><path d="M24 26c-2-4 2-6 0-10M32 26c-2-4 2-6 0-10M40 26c-2-4 2-6 0-10" stroke="#c9b48a"/>`,
  heart: `<path d="M32 54S10 41 10 25a11 11 0 0 1 22-3 11 11 0 0 1 22 3c0 16-22 29-22 29Z" fill="#f3dcd5" stroke="#94503e"/>
    <path d="M32 46V26M32 32c-4 0-6-3-6-6 4 0 6 2 6 6ZM32 30c4 0 6-2 6-6-4 0-6 2-6 6Z" stroke="#4f6247"/>`,
};

export function svg(name: string): string {
  const body = ART[name] ?? ART.herbs;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

/** Category → illustration used on cards without a photo. */
export function illustrationFor(category: string): string {
  const c = category.toLowerCase();
  if (/jul|højtid/.test(c)) return 'evergreen';
  if (/brød|bolle/.test(c)) return 'wheat';
  if (/småkage|konfekt/.test(c)) return 'rollingpin';
  if (/kage/.test(c)) return 'whisk';
  if (/dessert|sylt|konserv/.test(c)) return 'berries';
  if (/suppe|sauce|dressing|morgenmad/.test(c)) return 'bowl';
  if (/frokost/.test(c)) return 'bread';
  if (/snack|tapas/.test(c)) return 'apple';
  if (/drik/.test(c)) return 'cinnamon';
  return 'herbs';
}
