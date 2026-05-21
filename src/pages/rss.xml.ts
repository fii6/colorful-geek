import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { siteConfig } from '~/lib/site-config.js';
import { getPublishedPosts, postPath, stripMarkdown } from '~/lib/posts';

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();
  return rss({
    title: siteConfig.title,
    description: siteConfig.description || '',
    site: context.site || siteConfig.url,
    items: posts.slice(0, 20).map((post) => ({
      title: post.data.title,
      pubDate: new Date(post.data.date),
      description: post.data.description || stripMarkdown(post.body || '').slice(0, 200),
      link: postPath(post),
    })),
  });
}
