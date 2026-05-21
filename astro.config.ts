import { defineConfig } from 'astro/config';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse as parseYaml } from 'yaml';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import expressiveCode from 'astro-expressive-code';
import { pluginCollapsibleSections } from '@expressive-code/plugin-collapsible-sections';
import { pluginLineNumbers } from '@expressive-code/plugin-line-numbers';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import { toString as hastToString } from 'hast-util-to-string';
import remarkGithubBlockquoteAlert from 'remark-github-blockquote-alert';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import type { Plugin as VitePlugin } from 'vite';
import { siteConfig, themeConfig } from './src/lib/site-config.js';
import { postPathFromId, pagePathFromId } from './src/lib/paths.js';
import { pluginCustomCopyButton } from './src/plugins/expressive-code/custom-copy-button.ts';
import { pluginLanguageBadge } from './src/plugins/expressive-code/language-badge.ts';

interface MdNode {
  type?: string;
  lang?: string;
  value?: string;
  children?: MdNode[];
}

function remarkMermaidBlock() {
  const escape = (s: unknown): string =>
    String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const walk = (node: MdNode): void => {
    const kids = node && node.children;
    if (!Array.isArray(kids)) return;
    for (let i = 0; i < kids.length; i++) {
      const c = kids[i];
      if (c && c.type === 'code' && c.lang === 'mermaid') {
        kids[i] = { type: 'html', value: `<div class="mermaid">${escape(c.value)}</div>` };
      } else {
        walk(c);
      }
    }
  };
  return (tree: MdNode, file: { data: { astro?: { frontmatter?: { mermaid?: boolean } } } }) => {
    if (file.data.astro?.frontmatter?.mermaid !== true) return;
    walk(tree);
  };
}

function rehypeKatexFrontmatter(options?: Parameters<typeof rehypeKatex>[0]) {
  const transform = rehypeKatex(options);
  return (tree: unknown, file: { data: { astro?: { frontmatter?: { math?: boolean } } } }) => {
    if (file.data.astro?.frontmatter?.math !== true) return;
    return (transform as (t: unknown, f: unknown) => unknown)(tree, file);
  };
}

// Build a Map of URL pathname → lastmod ISO string by scanning the content
// directories and parsing each file's YAML frontmatter. The sitemap
// integration's serialize() hook reads from this map so search engines
// know when each page actually changed.
//
// URL path computation is delegated to src/lib/paths.ts so the keys here
// match the routes that posts.ts / pages emit at runtime — the two used
// to drift (e.g. foo/index.md was keyed as /posts/foo/index/ here but
// served at /posts/foo/, which silently broke every post's lastmod).
function buildLastmodMap(): Map<string, string> {
  const map = new Map<string, string>();
  const extractIso = (front: unknown): string | null => {
    if (!front || typeof front !== 'object') return null;
    const f = front as Record<string, unknown>;
    const raw = f.updated ?? f.date;
    if (raw == null) return null;
    const d = raw instanceof Date ? raw : new Date(String(raw));
    return Number.isNaN(+d) ? null : d.toISOString();
  };
  const scan = (dir: string, toPath: (id: string) => string, base: string = dir): void => {
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); }
    catch (e) { return; }
    for (const ent of entries) {
      const full = join(dir, ent.name);
      if (ent.isDirectory()) {
        scan(full, toPath, base);
        continue;
      }
      if (!ent.isFile()) continue;
      if (!/\.(md|mdx)$/.test(ent.name)) continue;
      const id = relative(base, full).replace(/\\/g, '/');
      const text = readFileSync(full, 'utf8');
      const fmMatch = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      let iso: string | null = null;
      if (fmMatch) {
        try { iso = extractIso(parseYaml(fmMatch[1])); }
        catch (e) {}
      }
      if (!iso) {
        try { iso = statSync(full).mtime.toISOString(); } catch (e) {}
      }
      if (iso) map.set(toPath(id), iso);
    }
  };
  scan('./src/content/posts', postPathFromId);
  scan('./src/content/pages', pagePathFromId);
  return map;
}

// Strip legacy .woff fallbacks from fontsource-emitted @font-face blocks and
// drop the matching .woff assets from the bundle. Every modern browser
// supports woff2; shipping woff doubles the font payload for no benefit.
function stripWoffPlugin(): VitePlugin {
  return {
    name: 'strip-woff-fallback',
    generateBundle(_options, bundle) {
      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (chunk.type === 'asset' && fileName.endsWith('.css')) {
          const src = typeof chunk.source === 'string'
            ? chunk.source
            : new TextDecoder().decode(chunk.source as Uint8Array);
          const next = src.replace(
            /,\s*url\([^)]+\)\s*format\(\s*["']woff["']\s*\)/g,
            ''
          );
          if (next !== src) chunk.source = next;
        }
        if (chunk.type === 'asset' && fileName.endsWith('.woff')) {
          delete bundle[fileName];
        }
      }
    },
  };
}

const LASTMOD_MAP = buildLastmodMap();
const postConfig = themeConfig.post || {};
const expressiveCodePlugins = [
  pluginCollapsibleSections(),
  pluginLineNumbers(),
];
if (postConfig.copy_code !== false) expressiveCodePlugins.push(pluginCustomCopyButton());
if (postConfig.lang_badge !== false) expressiveCodePlugins.push(pluginLanguageBadge());

const remarkPlugins: unknown[] = [remarkMermaidBlock];
if (postConfig.callouts !== false) remarkPlugins.push(remarkGithubBlockquoteAlert);
remarkPlugins.push(remarkMath);

const rehypePlugins: unknown[] = [rehypeSlug];
if (postConfig.heading_anchors !== false) {
  rehypePlugins.push([
    rehypeAutolinkHeadings,
    {
      behavior: 'prepend',
      properties: (element: { children?: unknown[] }) => {
        const text = hastToString(element as never).trim();
        return {
          className: ['headerlink'],
          ariaHidden: 'true',
          tabIndex: -1,
          ariaLabel: text ? `Permalink to ${text}` : 'Permalink',
        };
      },
    },
  ]);
}
rehypePlugins.push(rehypeKatexFrontmatter);

export default defineConfig({
  site: siteConfig.url,
  trailingSlash: 'ignore',
  prefetch: {
    defaultStrategy: 'tap',
  },
  integrations: [
    expressiveCode({
      themes: ['github-dark-high-contrast', 'github-light-default'],
      themeCssSelector: (theme) => `[data-theme='${theme.type}']`,
      useDarkModeMediaQuery: false,
      plugins: expressiveCodePlugins,
      defaultProps: {
        wrap: false,
        overridesByLang: {
          shellsession: { showLineNumbers: false },
        },
      },
      styleOverrides: {
        codeBackground: 'var(--codeblock-bg)',
        borderRadius: '0.75rem',
        borderColor: 'var(--code-border)',
        codeFontSize: '0.875rem',
        codeFontFamily:
          "var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace)",
        codeLineHeight: '1.5rem',
        frames: {
          editorBackground: 'var(--codeblock-bg)',
          terminalBackground: 'var(--codeblock-bg)',
          terminalTitlebarBackground: 'var(--codeblock-topbar-bg)',
          editorTabBarBackground: 'var(--codeblock-topbar-bg)',
          editorActiveTabBackground: 'none',
          editorActiveTabIndicatorBottomColor: 'var(--accent-fg)',
          editorActiveTabIndicatorTopColor: 'none',
          editorTabBarBorderBottomColor: 'var(--codeblock-topbar-bg)',
          terminalTitlebarBorderBottomColor: 'none',
        },
        textMarkers: {
          delHue: '0',
          insHue: '140',
          markHue: '210',
        },
      },
      frames: {
        showCopyToClipboardButton: false,
      },
    }),
    mdx(),
    sitemap({
      serialize(item) {
        try {
          const path = new URL(item.url).pathname;
          const lastmod = LASTMOD_MAP.get(path);
          if (lastmod) item.lastmod = lastmod;
        } catch (e) {}
        if (item.url.endsWith('/')) item.changefreq = 'weekly' as never;
        return item;
      },
    }),
  ],
  markdown: {
    remarkPlugins: remarkPlugins as never,
    rehypePlugins: rehypePlugins as never,
  },
  vite: {
    plugins: [stripWoffPlugin()],
  },
});
