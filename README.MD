# Federal Bureau of Front-End Development

A personal front-end developer portfolio, built as a federal classified case file. Each project is filed as an evidence exhibit, the owner is the subject on record, and the whole site reads like a document being scanned.

**Live:** https://portfolio-sergiu-sa.netlify.app/

**Repository:** https://github.com/sergiu-sa/portfolio_02

![Portfolio home page](./.github/screenshot.webp)

## About

This is my Portfolio 2 project for Noroff. The concept frames a developer portfolio as the case file of the fictional Federal Bureau of Front-End Development (FED).
Visitors browse official records; the projects are the evidence on file. The art direction is "Declassified": ink on cream paper over a dark or light stage, with a scarlet accent.

The site has six pages:

- **Case File Index** (`/`) home, with the subject brief, project teasers and the Lab
- **Subject Record** (`/record`) the about page, as a personnel dossier
- **Evidence File** (`/file/:id`) a dedicated page per project
- **Case Ledger** (`/ledger`) the full roll of every project
- **File a Request** (`/request`) the contact form, as an intake form
- **Lab Entry** (`/lab/:id`) a page per personal project

## Features

- Scan-reveal intro, scroll-driven reveals, and a custom INSPECT lens cursor
- Redaction blocks you can declassify on hover, click, or keyboard
- Accessible image lightbox and before/after evidence sliders
- A WebGL film-grain stage that degrades gracefully when WebGL is unavailable
- Dark and light themes, switched from the top bar and remembered
- The Lab: personal projects in a window on the home page; one opens to a live poster you can play with its keys
- A Spotify player on the Subject Record that loads only when you press play
- Contact form delivered through Netlify Forms

## Tech stack

- React 19 and Vite 6
- Tailwind CSS v4 and bespoke CSS in `src/styles/`
- GSAP for scan and scroll choreography
- React Router 7 for routing
- Raw WebGL for the stage shader
- Vitest and Testing Library for tests; ESLint and Prettier for quality

## Getting started

Uses Node 24, the version Netlify builds with.

```bash
git clone https://github.com/sergiu-sa/portfolio_02.git
cd portfolio_02
npm install
npm run dev
```

Then open the URL printed in the terminal (usually http://localhost:5173).

## Scripts

| Command                | What it does                       |
| ---------------------- | ---------------------------------- |
| `npm run dev`          | Start the Vite dev server          |
| `npm run build`        | Build for production into `dist/`  |
| `npm run preview`      | Serve the production build locally |
| `npm run lint`         | Run ESLint                         |
| `npm test`             | Run the Vitest suite               |
| `npm run test:watch`   | Rerun the tests on every change    |
| `npm run format`       | Format the codebase with Prettier  |
| `npm run format:check` | Check formatting, change nothing   |

## Project structure

```text
src/
  main.jsx            app entry, router root
  App.jsx             shared shell: WebGL canvas, INSPECT cursor, routes
  pages/              HomePage, RecordPage, FilePage, RequestPage, LedgerPage, LabPage
  components/         hero, pass card, evidence plates, lightbox, footer, etc.
  lib/                Lab helpers: the window grid, Sixfold lettering, taplog's coil
  styles/             CSS partials (tokens, base, shell, primitives, per page)
  data.js             most site content: projects, the subject record, the Lab
  webgl/grain.js      fullscreen film-grain shader
  hooks/              useParallax, useInspectCursor, useDocumentTitle
public/assets/        project and Lab screenshots, photos and marks
```

## Accessibility

The site targets WCAG AA: visible keyboard focus throughout, landmark and
heading structure, real form labels with announced errors, alt text on
meaningful images, and a contrast-checked palette.

## Deployment

Deployed on Netlify. Single-page-app routing is handled by
`public/_redirects` (`/* /index.html 200`) so deep links such as `/file/aucto`
resolve on direct load and refresh. The same file proxies `/lab-live/*` to the
lab's own site, so the Lab page can control the live poster.
