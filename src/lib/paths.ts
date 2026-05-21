// Pure URL-path helpers used by both runtime code (posts.ts, components)
// and build-time config (astro.config.ts). MUST NOT import `astro:content`
// or anything that pulls it in transitively — astro.config.ts is evaluated
// before the content layer is available.

function stripContentExt(id: string): string {
  return id.replace(/\.(md|mdx)$/, '');
}

export function postSlugFromId(id: string): string {
  return stripContentExt(id).replace(/\/index$/, '');
}

export function postPathFromId(id: string): string {
  return `/posts/${postSlugFromId(id)}/`;
}

export function pageSlugFromId(id: string): string {
  return stripContentExt(id);
}

export function pagePathFromId(id: string): string {
  return `/${pageSlugFromId(id)}/`;
}
