// Shared helpers used across pages and components.

import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { siteConfig } from './site-config.js';
import { postPathFromId, postSlugFromId } from './paths.js';

export type PostEntry = CollectionEntry<'posts'>;
export type TaxonomyField = 'categories' | 'tags';
export type TaxonomyValue = string | { name: string; slug?: string };

export interface TaxonomyItem {
  name: string;
  posts: PostEntry[];
  length: number;
  slug: string;
}

type MaybeDate = string | number | Date | null | undefined;

export function siteOrigin(site?: URL | string | null): string {
  return (site && site.toString().replace(/\/$/, '')) || siteConfig.url || '';
}

export function absoluteUrl(value?: string | null, site?: URL | string | null): string | undefined {
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  const origin = siteOrigin(site);
  if (!origin) return value;
  return value.startsWith('/') ? `${origin}${value}` : `${origin}/${value}`;
}

// Serialize JSON-LD so a stray `</script>` (or U+2028/U+2029) in any field
// cannot break out of the inline <script> block.
export function jsonLdSerialize(entry: unknown): string {
  return JSON.stringify(entry).replace(/[<\u2028\u2029]/g, (c) => {
    if (c === '<') return '\\u003c';
    if (c === '\u2028') return '\\u2028';
    return '\\u2029';
  });
}

export function normalizeList(v?: string | string[] | null): string[] {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

export function postSlug(entry: Pick<PostEntry, 'id'>): string {
  return postSlugFromId(entry.id);
}

export function postPath(entry: Pick<PostEntry, 'id'>): string {
  return postPathFromId(entry.id);
}

export async function getPublishedPosts(): Promise<PostEntry[]> {
  const posts = await getCollection('posts', (p) => p.data.published !== false && !p.data.draft);
  return posts.sort((a, b) => +new Date(b.data.date) - +new Date(a.data.date));
}

export function formatDate(d?: MaybeDate, fmt?: string): string {
  if (!d) return '';
  const date = new Date(d);
  const Y = String(date.getFullYear());
  const M = String(date.getMonth() + 1).padStart(2, '0');
  const D = String(date.getDate()).padStart(2, '0');
  const f = fmt || siteConfig.date_format || 'YYYY-MM-DD';
  return f.replace('YYYY', Y).replace('MM', M).replace('DD', D);
}

export function isoDate(d?: MaybeDate): string {
  return d ? new Date(d).toISOString() : '';
}

export function stripHtml(s?: unknown): string {
  if (!s) return '';
  return String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

// Strip common markdown syntax for plain-text use cases (description meta,
// OG / Twitter cards, JSON-LD descriptions). Order matters: remove fenced
// code blocks before inline code, images before links so the alt/text wins.
export function stripMarkdown(s?: unknown): string {
  if (!s) return '';
  let out = String(s);
  out = out.replace(/```[\s\S]*?```/g, ' ');     // fenced code
  out = out.replace(/~~~[\s\S]*?~~~/g, ' ');     // fenced code (~~~)
  out = out.replace(/`([^`]+)`/g, '$1');         // inline code
  out = out.replace(/!\[[^\]]*\]\([^)]*\)/g, ' '); // images
  out = out.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'); // links → text
  out = out.replace(/\[\^[^\]]+\]/g, ' ');       // footnote refs
  out = out.replace(/^\s{0,3}>+\s?/gm, '');      // blockquote markers
  out = out.replace(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/gim, ''); // GitHub alerts
  out = out.replace(/^#{1,6}\s+/gm, '');         // headings
  out = out.replace(/^\s*[-*+]\s+/gm, '');       // bullet markers
  out = out.replace(/^\s*\d+\.\s+/gm, '');       // ordered list markers
  out = out.replace(/^\s*[-*_]{3,}\s*$/gm, ' '); // hr
  out = out.replace(/\*\*([^*]+)\*\*/g, '$1');   // bold
  out = out.replace(/__([^_]+)__/g, '$1');       // bold
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1$2'); // italic *
  out = out.replace(/(^|[^_])_([^_\n]+)_/g, '$1$2');   // italic _
  out = out.replace(/~~([^~]+)~~/g, '$1');       // strikethrough
  out = out.replace(/<[^>]+>/g, ' ');            // raw HTML
  out = out.replace(/\s+/g, ' ').trim();
  return out;
}

// Heuristic content checks against raw markdown body, used to skip loading
// image-only assets on pages that don't need them.

export function detectImages(body?: unknown): boolean {
  if (!body) return false;
  const src = String(body);
  // Markdown image: ![alt](url)
  if (/!\[[^\]]*\]\([^)]+\)/.test(src)) return true;
  // Raw HTML <img ...>
  if (/<img\b/i.test(src)) return true;
  return false;
}

export function buildTaxonomy(posts: PostEntry[], field: TaxonomyField): TaxonomyItem[] {
  const map = new Map<string, PostEntry[]>();
  for (const post of posts) {
    for (const rawName of normalizeList(post.data[field])) {
      const name = String(rawName).trim();
      if (!name) continue;
      const items = map.get(name) || [];
      items.push(post);
      map.set(name, items);
    }
  }
  const items = Array.from(map.entries())
    .map(([name, items]) => ({ name, posts: items, length: items.length }));
  const baseCounts = new Map<string, number>();
  for (const item of items) {
    const base = taxonomySlug(item.name) || 'untitled';
    baseCounts.set(base, (baseCounts.get(base) || 0) + 1);
  }
  const used = new Set<string>();
  return items
    .map((item) => {
      const base = taxonomySlug(item.name) || 'untitled';
      const hash = shortHash(item.name);
      const count = baseCounts.get(base) || 0;
      let slug = count > 1 ? `${base}-${hash}` : base;
      let suffix = 2;
      while (used.has(slug)) {
        slug = `${base}-${hash}-${suffix++}`;
      }
      used.add(slug);
      return { ...item, slug };
    })
    .sort((a, b) => b.length - a.length);
}

export function tagHue(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (Math.imul(h, 31) + name.charCodeAt(i)) | 0;
  }
  return ((h % 360) + 360) % 360;
}

function shortHash(value: string): string {
  let h = 5381;
  const s = String(value);
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0;
  }
  return h.toString(36).slice(0, 6);
}

export function relatedPosts(post: PostEntry, all: PostEntry[], limit = 5): PostEntry[] {
  const tagSet = new Set(normalizeList(post.data.tags));
  const catSet = new Set(normalizeList(post.data.categories));

  return all
    .filter((p) => p.id !== post.id)
    .map((p) => {
      let score = 0;
      for (const t of normalizeList(p.data.tags)) if (tagSet.has(t)) score += 2;
      for (const c of normalizeList(p.data.categories)) if (catSet.has(c)) score += 1;
      return { post: p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => (b.score - a.score) || (+new Date(b.post.data.date) - +new Date(a.post.data.date)))
    .slice(0, limit)
    .map((x) => x.post);
}

// Translate a category/tag name into a URL slug. Keep CJK as-is;
// Astro encodes unsafe URL chars when generating the final href.
export function taxonomySlug(name: string): string {
  return String(name).trim().replace(/\s+/g, '-').toLowerCase();
}

function taxonomyPath(type: 'categories' | 'tags', value: TaxonomyValue): string {
  const raw = value && typeof value === 'object' ? (value.slug || value.name) : value;
  return `/${type}/${encodeURIComponent(taxonomySlug(raw))}/`;
}

export function categoryPath(category: TaxonomyValue): string {
  return taxonomyPath('categories', category);
}

export function tagPath(tag: TaxonomyValue): string {
  return taxonomyPath('tags', tag);
}
