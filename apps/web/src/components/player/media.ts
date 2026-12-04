const IMAGE_EXTENSION = /\.(?:jpe?g|png)$/i;

/**
 * True when a lesson file URL points to a jpg or png. Uploaded objects are
 * stored as `<prefix><uuid>.<ext>` (uploads module), so the signed URL path
 * ends with the extension that matches the file's content type.
 */
export function isImageFileUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    return IMAGE_EXTENSION.test(new URL(url, 'http://localhost').pathname);
  } catch {
    return false;
  }
}

/** Hostname of an external link, shown so the viewer knows where it leads. */
export function linkHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
