/**
 * URL slug base for a course title: `Anatomie générale` → `anatomie-generale`.
 * Accents are dropped and anything that is not a Latin letter or digit becomes
 * a dash; at most 60 characters. A title with no Latin letters or digits
 * (e.g. Arabic) gives an empty string: callers supply a fallback.
 */
export function slugify(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
}
