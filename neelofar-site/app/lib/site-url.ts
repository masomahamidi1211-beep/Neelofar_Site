export const siteOrigin = "https://www.neelofar.org";

export function absoluteSiteUrl(path: string) {
  return new URL(path, siteOrigin).href;
}
