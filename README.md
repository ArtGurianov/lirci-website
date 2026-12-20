# LIRCI Website (`lirci.artgurianov.com`)

Official presentation website and bilingual documentation (`en` / `ru`) for [LIRCI — Local Isolated Resumable CI](https://github.com/ArtGurianov/lirci).

## Stack

- **Next.js 16** (App Router, SSG with `generateStaticParams`)
- **Tailwind CSS v4** + **shadcn/ui**
- **next-intl** (`en` / `ru` locale-prefixed routing: `/en/...`, `/ru/...`)
- **Motion** (`motion/react`) for hardware-grade UI transitions and the interactive 25-job Attested Resume simulator
- **SEO & AEO**: `sitemap.xml`, `robots.txt`, dynamic OpenGraph image, `SoftwareApplication` / `TechArticle` / `FAQPage` / `BreadcrumbList` JSON-LD, `llms.txt`, and `llms-full.txt`

## Local Development

```sh
npm install
npm run dev
```

## Production Build

```sh
npm run typecheck
npm run build
```

## Deployment (Vercel)

Connect `ArtGurianov/lirci-website` in Vercel and attach the custom domain `lirci.artgurianov.com`. Optionally set `GITHUB_TOKEN` (public read-only) as an environment variable to raise the GitHub API rate limit for the server-cached `/api/stars` endpoint.
