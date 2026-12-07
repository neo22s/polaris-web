# polaris-web

The website and documentation for [Polaris](https://github.com/neo22s/polaris),
built with Astro and designed with [Hallmark](https://www.usehallmark.com/).
It targets standard shared hosting: PHP 8.1+, MySQL and FTP.

## Local

```bash
npm install
npm run dev
```

The default build targets the GitHub Pages project URL:

- `BASE_PATH=/polaris-web`
- `SITE_URL=https://neo22s.github.io`

## Build

```bash
npm run build
npm run preview
```

The output is `dist/`.

## Deploy

Push to `main`. `.github/workflows/deploy.yml` builds the site and publishes it
with GitHub Pages.

The first time, enable Pages with **Source: GitHub Actions** in the repository
settings.

## Custom domain

A project site works at `https://neo22s.github.io/polaris-web/` with no DNS
setup. For a nicer subdomain:

1. Create `public/CNAME` with the domain, for example `polaris.example.com`.
2. Point a DNS `CNAME` from that subdomain to `neo22s.github.io`.
3. Build with `BASE_PATH=/` and `SITE_URL=https://polaris.example.com` so the
   canonical URLs and the sitemap use the custom domain.
4. Set the custom domain in GitHub Pages and enable HTTPS.

The repository does not commit a domain it does not own; the default URL works
immediately.

## Content

- `src/content/docs/en` and `src/content/docs/es` — the bilingual documentation.
- `src/pages` — the landing pages, docs routes, 404.
- `src/styles/tokens.css` and `base.css` — the Hallmark Cobalt system.
- `src/styles/global.css` — the page styles and the Hallmark stamp.
