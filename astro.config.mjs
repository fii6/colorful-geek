import { defineConfig } from 'astro/config';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import expressiveCode from 'astro-expressive-code';
import { pluginCollapsibleSections } from '@expressive-code/plugin-collapsible-sections';
import { pluginLineNumbers } from '@expressive-code/plugin-line-numbers';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import remarkGithubBlockquoteAlert from 'remark-github-blockquote-alert';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { siteConfig, themeConfig } from './src/lib/site-config.js';
import { pluginCustomCopyButton } from './src/plugins/expressive-code/custom-copy-button.ts';
import { pluginLanguageBadge } from './src/plugins/expressive-code/language-badge.ts';

function remarkMermaidBlock() {
  const escape = (s) =>
    String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const walk = (node) => {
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
  return (tree, file) => {
    if (file.data.astro?.frontmatter?.mermaid !== true) return;
    walk(tree);
  };
}

function rehypeKatexFrontmatter(options) {
  const transform = rehypeKatex(options);
  return (tree, file) => {
    if (file.data.astro?.frontmatter?.math !== true) return;
    return transform(tree, file);
  };
}

// Build a Map of URL pathname → lastmod ISO string, scanned from
// src/content/posts and src/content/pages frontmatter. The sitemap
// integration's serialize() hook reads from this map so search engines
// know when each page actually changed.
function buildLastmodMap() {
  const map = new Map();
  // Extract a scalar value for `key` from a YAML frontmatter block.
  // Handles plain, single-quoted, and double-quoted values. Block scalars
  // (`>`, `|`) and arrays/maps return null — those forms aren't used for
  // dates in this project.
  const fmDate = (text, key) => {
    const re = new RegExp(`^${key}:[ \\t]*(.+?)[ \\t]*$`, 'm');
    const m = text.match(re);
    if (!m) return null;
    let v = m[1];
    if (v === '>' || v === '|' || v === '>-' || v === '|-') return null;
    // strip a matching pair of surrounding quotes
    if ((v.startsWith('"') && v.endsWith('"') && v.length >= 2) ||
        (v.startsWith("'") && v.endsWith("'") && v.length >= 2)) {
      v = v.slice(1, -1);
    }
    return v.trim() || null;
  };
  const scan = (dir, toPath, base = dir) => {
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
      const slug = relative(base, full).replace(/\\/g, '/').replace(/\.(md|mdx)$/, '');
      const text = readFileSync(full, 'utf8');
      const fmMatch = text.match(/^---\n([\s\S]*?)\n---/);
      const front = fmMatch ? fmMatch[1] : '';
      const updated = fmDate(front, 'updated') || fmDate(front, 'date');
      let iso;
      if (updated) {
        const d = new Date(updated);
        if (!Number.isNaN(+d)) iso = d.toISOString();
      }
      if (!iso) {
        try { iso = statSync(full).mtime.toISOString(); } catch (e) {}
      }
      if (iso) map.set(toPath(slug), iso);
    }
  };
  scan('./src/content/posts', (slug) => `/posts/${slug}/`);
  scan('./src/content/pages', (slug) => `/${slug}/`);
  return map;
}

// Strip legacy .woff fallbacks from fontsource-emitted @font-face blocks and
// drop the matching .woff assets from the bundle. Every modern browser
// supports woff2; shipping woff doubles the font payload for no benefit.
function stripWoffPlugin() {
  return {
    name: 'strip-woff-fallback',
    generateBundle(_options, bundle) {
      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (chunk.type === 'asset' && fileName.endsWith('.css')) {
          const src = typeof chunk.source === 'string'
            ? chunk.source
            : new TextDecoder().decode(chunk.source);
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

const remarkPlugins = [remarkMermaidBlock];
if (postConfig.callouts !== false) remarkPlugins.push(remarkGithubBlockquoteAlert);
remarkPlugins.push(remarkMath);

const rehypePlugins = [rehypeSlug];
if (postConfig.heading_anchors !== false) {
  rehypePlugins.push([
    rehypeAutolinkHeadings,
    {
      behavior: 'prepend',
      properties: { className: ['headerlink'], ariaHidden: 'true', tabIndex: -1 },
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
  image: {
    service: { entrypoint: 'astro/assets/services/noop' },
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
          delHue: 0,
          insHue: 140,
          markHue: 210,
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
        if (item.url.endsWith('/')) item.changefreq = 'weekly';
        return item;
      },
    }),
  ],
  markdown: {
    remarkPlugins,
    rehypePlugins,
  },
  vite: {
    plugins: [stripWoffPlugin()],
  },
});
