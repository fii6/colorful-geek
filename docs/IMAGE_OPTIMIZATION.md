# 图片优化指南

## 自动优化

项目已配置 Astro 内置图片优化功能，支持：

- 自动生成 WebP 格式
- 响应式图片尺寸
- 懒加载（loading="lazy"）
- 异步解码（decoding="async"）

## 在 Markdown 中使用优化图片

### 方法 1: 使用 Astro Image 组件（推荐）

在 `.mdx` 文件中：

```mdx
---
title: 我的文章
---

import { Image } from 'astro:assets';
import myImage from '../assets/my-image.jpg';

<Image src={myImage} alt="描述文字" width={800} height={600} />
```

### 方法 2: 标准 Markdown 语法

在 `.md` 文件中使用标准语法，图片会自动添加懒加载：

```markdown
![描述文字](/img/my-image.jpg)
```

脚本会自动为所有文章内的图片添加：
- `loading="lazy"` - 懒加载
- `decoding="async"` - 异步解码

## 远程图片

配置文件已允许以下域名的远程图片：
- myimgbed.pages.dev
- linux.do
- 所有 HTTPS 协议的图片

## 性能提示

1. **使用本地图片**：放在 `public/img/` 或 `src/assets/` 目录
2. **优化尺寸**：上传前压缩图片，建议宽度不超过 1920px
3. **使用 WebP**：Astro 会自动生成 WebP 格式
4. **添加 alt 文本**：提升 SEO 和可访问性
