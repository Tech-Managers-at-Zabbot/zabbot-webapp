// Only reuse a versioned, untransformed image URL from our own Cloudinary cloud.
export function originalImageUrl(value: string, cloudName: string): string | null {
  try {
    const url = new URL(value.trim());
    if (!cloudName || url.origin !== "https://res.cloudinary.com" ||
        url.username || url.password || url.search || url.hash) return null;
    const prefix = "/" + cloudName + "/image/upload/";
    if (!url.pathname.startsWith(prefix)) return null;
    const asset = url.pathname.slice(prefix.length);
    if (!/^v[0-9]+\/(?:[^/]+\/)*[^/]+\.(?:jpe?g|png|webp|avif|gif)$/i.test(asset) ||
        /%(?:2f|5c|00)/i.test(asset)) return null;
    return url.href;
  } catch {
    return null;
  }
}
