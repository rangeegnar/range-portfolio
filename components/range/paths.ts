// Empty for Next.js; the static build sets this to the repository mount point.
export const pagesBase = process.env.NEXT_PUBLIC_PAGES_BASE || ''

export function sitePath(path: string, base = pagesBase) {
  if (!base || !path.startsWith('/')) return path
  const cut = path.search(/[?#]/)
  const route = cut < 0 ? path : path.slice(0, cut)
  const suffix = cut < 0 ? '' : path.slice(cut)
  const slash = route.endsWith('/') || route.includes('.') ? '' : '/'
  return base + route + slash + suffix
}
