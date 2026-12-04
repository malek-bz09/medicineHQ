/**
 * Resolves a local asset path (e.g. "/src/assets/images/hero_medical_learning_1794661804008.jpg")
 * to its Next.js public URL (/assets/images/...)
 */
export function resolveAssetUrl(path?: string): string | undefined {
  if (!path) return undefined;
  if (path.startsWith('data:image/')) return path;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (path.startsWith('covers/')) {
    const baseUrl = process.env.NEXT_PUBLIC_ASSET_BASE_URL?.replace(/\/+$/, '');
    return baseUrl ? `${baseUrl}/${path}` : undefined;
  }
  const filename = path.split('/').pop();
  if (filename) {
    return `/assets/images/${filename}`;
  }
  return path;
}
