const imageModules = import.meta.glob('./images/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const imageMapByFilename: Record<string, string> = Object.fromEntries(
  Object.entries(imageModules).map(([key, url]) => {
    const filename = key.split('/').pop() || key;
    return [filename, url];
  })
);

/**
 * Resolves a local asset path (e.g. "/src/assets/images/hero_medical_learning_1794661804008.jpg")
 * to its Vite-bundled URL so both dev and production builds load cleanly without 404s.
 */
export function resolveAssetUrl(path?: string): string | undefined {
  if (!path) return undefined;
  const filename = path.split('/').pop();
  if (filename && imageMapByFilename[filename]) {
    return imageMapByFilename[filename];
  }
  return path;
}
