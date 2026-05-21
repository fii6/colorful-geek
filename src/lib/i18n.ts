// i18n strings — port of themes/colorful-geek/languages/{en,zh-CN}.yml
// Active language is picked from siteConfig.language.

import { siteConfig, type Language } from './site-config.js';

type Strings = {
  menu: { home: string; archives: string; tags: string; categories: string; about: string; links: string };
  post: {
    read_more: string; updated: string; posted: string; toc: string; related: string;
    prev: string; next: string; copy: string; copied: string; min: string;
  };
  search: { placeholder: string; no_results: string; results_count: string; navigate: string; open: string; close: string };
  archive: { title: string; count: string };
  tags: { title: string; count: string };
  categories: {
    title: string;
    col_name: string;
    col_items: string;
    col_modified: string;
    nav_back: string;
    nav_forward: string;
    nav_home: string;
    fm_count_one: string;
    fm_count_many: string;
    status_folders: string;
    status_posts_total: string;
  };
  pagination: { prev: string; next: string };
  error: { '404': { title: string; message: string; home: string } };
  footer: { powered_by: string; theme: string };
  license: {
    author: string; url: string; declare: string;
    notice_prefix: string; notice_suffix: string;
  };
  reward: { button: string; default_title: string; default_desc: string };
};

const strings: Record<Language, Strings> = {
  'zh-CN': {
    menu: {
      home: '首页',
      archives: '归档',
      tags: '标签',
      categories: '分类',
      about: '关于',
      links: '友链',
    },
    post: {
      read_more: '阅读全文',
      updated: '更新于',
      posted: '发布于',
      toc: '目录',
      related: '相关文章',
      prev: '上一篇',
      next: '下一篇',
      copy: '复制',
      copied: '已复制',
      min: '分钟',
    },
    search: {
      placeholder: '输入关键词搜索...',
      no_results: '没有找到结果',
      results_count: '条结果',
      navigate: '导航',
      open: '打开',
      close: '关闭',
    },
    archive: { title: '归档', count: '篇文章' },
    tags: { title: '标签', count: '篇' },
    categories: {
      title: '分类',
      col_name: '名称',
      col_items: '文章数',
      col_modified: '最近更新',
      nav_back: '后退',
      nav_forward: '前进',
      nav_home: '主页',
      fm_count_one: '项',
      fm_count_many: '项',
      status_folders: '{n} 个分类',
      status_posts_total: '共 {n} 篇文章',
    },
    pagination: { prev: '上一页', next: '下一页' },
    error: {
      '404': { title: '404 — 页面未找到', message: '请求的路径不存在', home: 'cd ~' },
    },
    footer: { powered_by: '驱动', theme: '主题' },
    license: {
      author: '作者',
      url: '链接',
      declare: '版权',
      notice_prefix: '本文采用',
      notice_suffix: '国际许可协议进行许可,转载请注明出处。',
    },
    reward: {
      button: '打赏',
      default_title: '请作者喝杯咖啡 ☕',
      default_desc: '如果这篇文章对你有帮助,可以请我喝杯咖啡 ❤️',
    },
  },
  en: {
    menu: {
      home: 'home',
      archives: 'archives',
      tags: 'tags',
      categories: 'categories',
      about: 'about',
      links: 'links',
    },
    post: {
      read_more: 'read more',
      updated: 'updated',
      posted: 'posted',
      toc: 'table of contents',
      related: 'related posts',
      prev: 'prev',
      next: 'next',
      copy: 'copy',
      copied: 'copied',
      min: 'min',
    },
    search: {
      placeholder: 'type to search...',
      no_results: 'no matches',
      results_count: 'results',
      navigate: 'navigate',
      open: 'open',
      close: 'close',
    },
    archive: { title: 'archives', count: 'posts' },
    tags: { title: 'tags', count: 'posts' },
    categories: {
      title: 'categories',
      col_name: 'Name',
      col_items: 'Items',
      col_modified: 'Modified',
      nav_back: 'Back',
      nav_forward: 'Forward',
      nav_home: 'Home',
      fm_count_one: 'item',
      fm_count_many: 'items',
      status_folders: '{n} folders',
      status_posts_total: '{n} posts total',
    },
    pagination: { prev: 'prev', next: 'next' },
    error: {
      '404': { title: '404 — not found', message: 'the requested path does not exist', home: 'cd ~' },
    },
    footer: { powered_by: 'powered by', theme: 'theme' },
    license: {
      author: 'author',
      url: 'link',
      declare: 'license',
      notice_prefix: 'This work is licensed under',
      notice_suffix: '. Please cite the source when reposting.',
    },
    reward: {
      button: 'Reward',
      default_title: 'Buy me a coffee ☕',
      default_desc: 'If this article was helpful, consider buying me a coffee ❤️',
    },
  },
};

const ACTIVE: Strings = strings[siteConfig.language] || strings.en;

// Returns the value at the given dotted path. May be a string leaf or a
// nested object (callers like 404.astro destructure `t('error.404')`).
// Falls back to the path string if the lookup misses.
export function t(path: string): any {
  const value = path
    .split('.')
    .reduce<unknown>((o, k) => (o == null ? undefined : (o as Record<string, unknown>)[k]), ACTIVE);
  return value ?? path;
}

// Interpolate {key} placeholders in an i18n template string.
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ''));
}
