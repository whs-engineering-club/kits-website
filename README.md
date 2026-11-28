# WHS Engineering Club kits website

A site for the club's four low-cost engineering kits for Title I classrooms (ECE, Mechanical, Aerospace, Biomedical): what is in each kit, the week-by-week lesson plan, bonus lessons, a step-by-step build guide with a 3D model for every step of every project, and the three-class Intro to Arduino mini-unit.

Each kit has its own colour, which follows it into tiles, headers and the 3D background. Type is Space Grotesk.

## Layout

| Path | What it is |
| --- | --- |
| `data/kits.mjs` | Kit content: parts, concepts, build guides, the Arduino mini-unit. Edit this, then run `npm run build`. |
| `data/plans.mjs` | Week-by-week lesson plans and bonus lessons for each kit (from the club's lesson-plan document). |
| `data/step-details.mjs` | A short "what this step does and why" note for every build step. |
| `data/es.mjs` | Spanish translations of all the kit content, keyed by the English text. `npm run build` writes `site/data-es.js` from it and lists any text still missing a translation. |
| `site/i18n.js` | The English / Spanish switch in the header. Interface text is written inline as `t('English', 'Español')`; the choice is remembered per browser, and a first visit follows the browser's language. |
| `site/labels-es.js` | Spanish captions for the 3D step models, keyed by the English caption. |
| `site/` | The frontend (plain HTML/CSS/JS, no build tools). `site/data.js` is generated. |
| `site/app.js` | Page templates (home, kits, kit, build, Arduino unit). |
| `site/core.js` | Router, shared page blocks, and the build-page controller that keeps the steps and the 3D model in sync. |
| `site/viewer.js` | The 3D step viewer and the thumbnail renderer (three.js, vendored in `site/vendor/`). |
| `site/motion.js` | Home-page scroll motion: word-mask headings, number and hairline reveals, and the live 3D model in each pinned kit scene. The pinned hero and the kit section itself are CSS scroll-driven animations (section 3 of `styles.css`). Everything is skipped under reduced motion. |
| `site/hero-anim.js` | The home hero's per-build animations (bridge breaks, light flashes, glider flies, water filter runs). Wraps the model builders, so `site/models/` is untouched. |
| `site/vendor/number-flow.js` | NumberFlow 0.6.2 (MIT), vendored; animates the stats and the step counter. |
| `site/models/<kit>.js` | One 3D model per project. Each part is tagged with the step that adds it. |
| `scripts/shots.cjs` | Renders every step of a model to one image: `node scripts/shots.cjs ece/led-circuit out.png`. |
| `server/server.mjs` | Small server: serves `site/` and a read-only JSON API of the kit content. No dependencies. |
| `.github/workflows/pages.yml` | Publishes `site/` to GitHub Pages on every push to `main`. |

## Running Link

https://whs-engineering-club.github.io/kits-website/

## The server

The published site is static and does not use the server. `npm start` exists to run the site locally and to expose the kit content as JSON:

| Path | Returns |
| --- | --- |
| `/api/kits` | Kit summaries with their project lists. |
| `/api/kits/:kit` | One full kit. |
| `/api/kits/:kit/:project` | One build guide. |
| `/api/curriculum` | The Arduino mini-unit. |

It is read-only and stores nothing. Environment variables: `PORT` (default 3000), `ALLOWED_ORIGIN` (CORS origin; default `*`).

## Publishing

`.github/workflows/pages.yml` publishes `site/` to GitHub Pages on every push to `main`.

## Content sources

Kit contents, concepts, project lists, parts links and the Arduino lessons come from the club's planning spreadsheet. The week-by-week plans and bonus lessons come from the club's "STEM Kit Lesson Plans" document. The step-by-step build guides, step explanations, example sketches and 3D models were written for this site (the models are drawn in code as diagrams, not CAD files of real parts) and should be tried out by the club before they are used in a classroom.
