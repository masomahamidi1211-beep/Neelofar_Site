export const siteOrigin = "https://www.neelofar.org";

export const bilingualPaths = ["/", "/about", "/contact"] as const;

export function englishPath(persianPath: string) {
  return persianPath === "/" ? "/en" : `/en${persianPath}`;
}

export function absoluteSiteUrl(path: string) {
  return new URL(path, siteOrigin).href;
}

export function languageAlternates(persianPath: string) {
  if (!bilingualPaths.some((path) => path === persianPath)) return undefined;

  const fa = absoluteSiteUrl(persianPath);
  return { fa, en: absoluteSiteUrl(englishPath(persianPath)), "x-default": fa };
}
