# thousandsNight Blog

基于 [Astro](https://astro.build/) + [AstroPaper](https://github.com/satnaing/astro-paper) 构建的个人博客。

- 站点地址：[https://blog.zexiu.site](https://blog.zexiu.site)
- 源码仓库：[https://github.com/thousandsNight/thousandsNight.github.io](https://github.com/thousandsNight/thousandsNight.github.io)

## 本地开发

```bash
pnpm install
pnpm dev
```

## 构建

```bash
pnpm build
pnpm preview
```

## Cloudflare Pages 部署配置

- **Framework preset**: `Astro`（或 `None`）
- **Build command**: `pnpm build`
- **Build output directory**: `dist`
- **Node.js 版本环境变量**: `NODE_VERSION = 22`（或 `24`）
- **Custom domain**: `blog.zexiu.site`
