// Single source of truth for site + theme settings.
// Central site and theme configuration.

export const siteConfig = {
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

export const themeConfig = {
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
    avatar: 'https://myimgbed.pages.dev/file/1746291377487_file-8bwdCTifiX9rZRgLns5P3T.webp',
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
    reading_time: false,
    word_count: false,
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
    type: 'by-nc-sa', // by | by-sa | by-nc | by-nc-sa | by-nd | by-nc-nd | zero
    version: '4.0',
    url: undefined, // optional override
  },

  reward: {
    enable: false,
    title: '请作者喝杯咖啡 ☕',
    description: '如果觉得这篇文章对你有帮助,可以请我喝杯咖啡 ❤️',
    methods: [
      // { name: '微信', qrcode: '/img/reward-wechat.png' },
    ],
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
    default_mode: 'light', // 'dark' | 'light'
    toggle: true,
    font_mono: '"JetBrains Mono", "Fira Code", "SFMono-Regular", "Menlo", "Consolas", monospace',
    font_sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "微软雅黑", sans-serif',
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
      avatar:
        'https://linux.do/uploads/default/optimized/3X/9/d/9dd49731091ce8656e94433a26a3ef36062b3994_2_180x180.png',
      description: '真诚、友善、团结的技术社区',
    },
  ],

  favicon: '/img/favicon.svg',
  since: '2024-02-03',
};
