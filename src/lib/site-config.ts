// Single source of truth for site + theme settings.
// Central site and theme configuration.

export type Language = 'zh-CN' | 'en';

export interface SiteConfig {
  url: string;
  title: string;
  subtitle: string;
  description: string;
  keywords: string;
  author: string;
  language: Language;
  date_format: string;
  per_page: number;
  feed: { path: string };
  og_image: string | undefined;
  twitter_handle: string;
}

export interface ThemeConfig {
  brand: { title: string; window_controls: boolean; logo_text: string };
  header: { show_search: boolean; show_theme_toggle: boolean };
  menu: Record<string, string>;
  sidebar: {
    enable: boolean;
    position: 'left' | 'right';
    widgets: string[];
    show_on: string[];
  };
  profile: {
    enable: boolean;
    avatar: boolean;
    username: string;
    bio: string;
    social: Record<string, string>;
  };
  post: {
    toc: boolean;
    toc_max_depth: number;
    reading_progress: boolean;
    copy_code: boolean;
    related_posts: number;
    show_updated: boolean;
    fancybox: boolean;
    external_link: boolean;
    heading_anchors: boolean;
    callouts: boolean;
    lang_badge: boolean;
  };
  license: {
    enable: boolean;
    type: 'by' | 'by-sa' | 'by-nc' | 'by-nc-sa' | 'by-nd' | 'by-nc-nd' | 'zero';
    version: string;
    url: string | undefined;
  };
  reward: {
    enable: boolean;
    title: string;
    description: string;
    methods: { name: string; qrcode: string }[];
  };
  back_to_top: { enable: boolean; threshold: number };
  search: { enable: boolean; hotkey: string };
  appearance: {
    default_mode: 'dark' | 'light';
    toggle: boolean;
    font_mono: string;
    font_sans: string;
    title_font_family: string;
    accent: string;
    theme_color: string;
    title_separator: string;
    article_font_family: string;
  };
  custom_css: string[];
  custom_js: string[];
  assets: {
    katex_css: string;
    fancybox_css: string;
    fancybox_js: string;
    mermaid_esm: string;
  };
  footer: {
    copyright: string;
    show_powered_by: boolean;
    links: { name: string; url: string }[];
  };
  friend_links: {
    name: string;
    url: string;
    avatar: string;
    description: string;
  }[];
  favicon: string;
  since: string;
}

export const siteConfig: SiteConfig = {
  url: 'https://ericlee.pages.dev',
  title: 'Colorful Geek',
  subtitle: 'A terminal-style blog',
  description: 'Eric Lee 的技术博客，记录 Termux、Linux、Cloudflare、OpenClaw 与自动化实践。',
  keywords: 'Termux, Linux, Cloudflare, OpenClaw, Android, 自动化, 技术博客',
  author: 'Eric Lee',
  language: 'zh-CN',
  date_format: 'YYYY-MM-DD',
  per_page: 6,
  feed: { path: '/rss.xml' },
  og_image: undefined,
  // SEO defaults. Pages without their own cover image simply omit og:image
  // rather than show a stretched favicon in social cards. Set `og_image` to
  // a wide PNG/JPG (e.g. '/img/og-card.png') if you want a fallback card.
  twitter_handle: 'x_ericlee',
};

export const themeConfig: ThemeConfig = {
  brand: {
    title: 'Colorful Geek',
    window_controls: true,
    logo_text: '>_',
  },

  header: {
    show_search: true,
    show_theme_toggle: true,
  },

  menu: {
    home: '/',
    archives: '/archives/',
    categories: '/categories/',
    links: '/links/',
  },

  sidebar: {
    enable: true,
    position: 'right',
    widgets: ['profile', 'categories', 'tags'],
    show_on: ['home'],
  },

  profile: {
    enable: true,
    avatar: true,
    username: 'Eric Lee',
    bio: '我是风，自由的风。',
    social: {
      twitter: 'https://x.com/x_ericlee',
      telegram: 'https://t.me/null',
      email: 'mailto:ericlee@outlook.be',
    },
  },

  post: {
    toc: false,
    toc_max_depth: 3,
    reading_progress: true,
    copy_code: true,
    related_posts: 0,
    show_updated: true,
    fancybox: true,
    external_link: true,
    heading_anchors: true,
    callouts: true,
    lang_badge: false,
  },

  license: {
    enable: true,
    type: 'by-nc-sa',
    version: '4.0',
    url: undefined,
  },

  reward: {
    enable: false,
    title: '请作者喝杯咖啡 ☕',
    description: '如果觉得这篇文章对你有帮助,可以请我喝杯咖啡 ❤️',
    methods: [],
  },

  back_to_top: {
    enable: true,
    threshold: 320,
  },

  search: {
    enable: true,
    hotkey: '/',
  },

  appearance: {
    default_mode: 'light',
    toggle: true,
    font_mono: '"JetBrains Mono", "Fira Code", "SFMono-Regular", "Menlo", "Consolas", monospace',
    font_sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "微软雅黑", sans-serif',
    title_font_family:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", "微软雅黑", "PingFang SC", "Hiragino Sans GB", sans-serif',
    accent: '#58a6ff',
    theme_color: '#0d1117',
    title_separator: ' · ',
    article_font_family:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "微软雅黑", sans-serif',
  },

  custom_css: [],
  custom_js: [],

  // Per-feature CDN URLs. Loaded only on pages that actually need them
  // (post pages with math / images / mermaid blocks). Override these to
  // self-host or pin a different version.
  assets: {
    katex_css: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css',
    fancybox_css: 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5/dist/fancybox/fancybox.css',
    fancybox_js: 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5/dist/fancybox/fancybox.umd.js',
    mermaid_esm: 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs',
  },

  footer: {
    copyright: '&copy; 2026 Eric All Rights reserved.',
    show_powered_by: true,
    links: [],
  },

  friend_links: [
    {
      name: 'Linux Do 社区',
      url: 'https://linux.do',
      avatar: 'linux-do.png',
      description: '真诚、友善、团结的技术社区',
    },
  ],

  favicon: '/img/favicon.svg',
  since: '2024-02-03',
};
