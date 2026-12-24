export function isAllowedOrigin(origin: string | null, fetchSite: string | null, protocol: string, host: string | null): boolean {
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return false;
  if (!origin) return !fetchSite;
  return Boolean(host && origin === `${protocol}//${host}`);
}
