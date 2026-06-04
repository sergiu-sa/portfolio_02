# Federal Bureau of Front-End Development

A personal front-end developer portfolio, built as a federal classified case file. Each project is filed as an evidence exhibit, the owner is the subject on record, and the whole site reads like a document being scanned on a dark stage.

**Live:** https://portfolio-sergiu-sa.netlify.app/
**Repository:** https://github.com/sergiu-sa/portfolio_02

![Portfolio home page](./.github/screenshot.webp)

## About

This is my Portfolio 2 project for Noroff. The concept frames a developer portfolio as the case file of the fictional Federal Bureau of Front-End Development (FED).
Visitors browse official records; the projects are the evidence on file. The art direction is "Declassified": ink on cream paper over a dark stage, with a single scarlet accent.

The site has five pages:

- **Case File Index** (`/`) home, with the subject brief and project teasers
- **Subject Record** (`/record`) the about page, as a personnel dossier
- **Evidence File** (`/file/:id`) a dedicated page per project
- **Case Ledger** (`/ledger`) the full roll of every project
- **File a Request** (`/request`) the contact form, as an intake form

## Features

- Scan-reveal intro, scroll-driven reveals, and a custom INSPECT lens cursor
- Redaction blocks you can declassify on hover, click, or keyboard
- Accessible image lightbox and before/after evidence sliders
- A WebGL film-grain stage that degrades gracefully when WebGL is unavailable
- Full keyboard operability, screen-reader semantics, and WCAG AA contrast
- Responsive from 320px upward; every animation respects reduced-motion
- Contact form delivered through Netlify Forms

## Tech stack

- React 19 and Vite 6
- Tailwind CSS v4 for layout utilities, plus bespoke CSS in `src/styles/`
- GSAP for scan and scroll choreography
- React Router 7 for routing
- Raw WebGL for the stage shader
- Vitest and Testing Library for tests; ESLint and Prettier for quality

## Getting started

Requires Node 22.

```bash
git clone https://github.com/sergiu-sa/portfolio_02.git
cd portfolio_02
npm install
npm run dev
```

Then open the URL printed in the terminal (usually http://localhost:5173).

## Scripts

| Command           | What it does                       |
| ----------------- | ---------------------------------- |
| `npm run dev`     | Start the Vite dev server          |
| `npm run build`   | Build for production into `dist/`  |
| `npm run preview` | Serve the production build locally |
| `npm run lint`    | Run ESLint                         |
| `npm test`        | Run the Vitest suite               |
| `npm run format`  | Format the codebase with Prettier  |

## Project structure

```bash
src/
  main.jsx            app entry, router root
  App.jsx             shared shell: WebGL canvas, INSPECT cursor, routes
  pages/              HomePage, RecordPage, FilePage, RequestPage, LedgerPage
  components/         hero, pass card, evidence plates, lightbox, footer, etc.
  styles/             CSS partials (tokens, base, shell, primitives, per page)
  data.js             all site content lives here
  webgl/grain.js      fullscreen grain and vignette shader
  hooks/              useParallax, useInspectCursor
public/assets/        project screenshots and marks
```

## Accessibility

The site targets WCAG AA: visible keyboard focus throughout, landmark and
heading structure, real form labels with announced errors, alt text on
meaningful images, and a contrast-checked palette. All motion is gated behind
`prefers-reduced-motion`.

## Deployment

Deployed on Netlify. Single-page-app routing is handled by
`public/_redirects` (`/* /index.html 200`) so deep links such as `/file/aucto`
resolve on direct load and refresh.
