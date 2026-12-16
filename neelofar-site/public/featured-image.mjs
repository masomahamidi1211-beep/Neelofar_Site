/** @param {string} segment */
export function decodeImageSegment(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/** @param {unknown} value */
export function featuredImageUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const source = value.trim();
  if (/^(?:https?:)?\/\//i.test(source)) {
    try {
      return new URL(source.startsWith("//") ? "https:" + source : source).href;
    } catch {
      return null;
    }
  }
  // Stored repository paths and pasted public paths refer to the same asset.
  let path = source.replace(/^\/+/, "").replace(/^(?:neelofar-site\/)?public\//, "");
  if (/^[a-z][a-z\d+.-]*:/i.test(path)) return null;
  if (!path.includes("/") && !source.startsWith("/")) path = "uploads/" + path;
  const segments = path.split("/").map(decodeImageSegment);
  if (segments.some((segment) => !segment || segment === "." || segment === ".." || /[/\\\x00-\x1f]/.test(segment))) {
    return null;
  }
  return "/" + segments.map(encodeURIComponent).join("/");
}

/** @param {unknown} value */
export function featuredImagePosition(value) {
  const position = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  return /^\d+(?:\.\d+)?% \d+(?:\.\d+)?%$/.test(position) ? position : "50% 20%";
}
