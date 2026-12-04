# OnePunya Code Hub

Subdomain project for `https://code.onepunya.my.id`, built with Astro 5.

## Features

- GitHub repository discovery for the configured account (`onepunya` by default).
- Search and language filters.
- Automatic README.md rendering.
- Repository file explorer and source viewer with syntax highlighting.
- Copy source and download the repository as ZIP.
- Responsive desktop and mobile layout.
- OnePunya favicon and touch icon sourced from the existing project assets.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Optional environment variable:

- `GITHUB_TOKEN`: GitHub token with public repository read access. It increases the GitHub API rate limit. Never commit `.env`.

## Build

```bash
npm run build
npm run preview
```

## Deploy to Vercel

Import this project into Vercel, deploy it, then add `code.onepunya.my.id` as a domain. The included `vercel.json` rewrites requests for that host to the statically generated `/code` pages. Configure the DNS record as instructed by Vercel.

Repository metadata, README files, and the file tree are fetched from GitHub at build time. Re-deploy to refresh repository listings and documentation. The source viewer fetches the selected raw file from GitHub in the browser.
