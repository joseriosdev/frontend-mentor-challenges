# Frontend Mentor Challenges

A collection of my solutions to [Frontend Mentor](https://www.frontendmentor.io/challenges) challenges, from **Newbie** to **Guru**, including solo work and team collaborations.

**🔗 Live showcase: [josechallenges.netlify.app](https://josechallenges.netlify.app/)**

> AI is used as a mentor, not a shortcut. This repo is my playground for mastering frontend fundamentals and architecture through intentional practice, trying a different tool or approach in each challenge.

---

## Projects

### 🟦 Newbie

| Project | Stack | Links |
| --- | --- | --- |
| Interactive Rating | HTML/CSS · JS | [Code](docs/newbie/interactive-rating/) · [Live](https://josechallenges.netlify.app/newbie/interactive-rating/) |
| FAQ Component | React | [Live](https://joseriosdev.github.io/faq-cmp-frontendMentor/) *(separate repo)* |
| Social Proof Section | HTML/CSS | [Code](docs/newbie/social-proof-section/) · [Live](https://josechallenges.netlify.app/newbie/social-proof-section/) |
| Article Preview Component | HTML/CSS · JS | [Code](docs/newbie/article-preview-component/) · [Live](https://josechallenges.netlify.app/newbie/article-preview-component/) |
| Four Card Feature | HTML/CSS | [Code](docs/newbie/four-cards/) · [Live](https://josechallenges.netlify.app/newbie/four-cards/) |
| Ping Coming Soon | HTML/CSS · JS | [Code](docs/newbie/ping-coming-soom/) · [Live](https://josechallenges.netlify.app/newbie/ping-coming-soom/) |
| 3 Column Card | HTML/CSS | [Code](docs/newbie/3-col-card/) · [Live](https://josechallenges.netlify.app/newbie/3-col-card/) |
| Profile Card | HTML/CSS | [Code](docs/newbie/profile-card-component/) · [Live](https://josechallenges.netlify.app/newbie/profile-card-component/) |
| Single Price | HTML/CSS | [Code](docs/newbie/single-price/) · [Live](https://josechallenges.netlify.app/newbie/single-price/) |

### 🟩 Junior

| Project | Stack | Links |
| --- | --- | --- |
| Crowdfunding Product Page | Web Components · JS modules | [Code](docs/junior/crowdfunding/) · [Live](https://josechallenges.netlify.app/junior/crowdfunding/) *(collaborative)* |
| Advice Generator | HTML/CSS · JS · API | [Code](docs/junior/advice-generator/) · [Live](https://josechallenges.netlify.app/junior/advice-generator/) |
| Blogr Landing Page | HTML/CSS · JS | [Live](https://brownny87.github.io/blogr-landing-page-main/) *(collaborative, separate repo)* |
| Testimonials Grid Section | HTML/CSS | [Code](docs/junior/testimonials-grid-section-main/) · [Live](https://josechallenges.netlify.app/junior/testimonials-grid-section-main/) |
| Typing Speed Test | React · TypeScript | [Code](docs/junior/typing-speed-test/) · [Live](https://josechallenges.netlify.app/junior/typing-speed-test/dist/) |
| Sunnyside Agency Landing Page | Angular · TypeScript · SASS | [Code](docs/junior/sunnyside-agency-landing-page/) · [Live](https://josechallenges.netlify.app/junior/sunnyside-agency-landing-page/dist/) |
| Product List with Cart | SolidJS · TypeScript · Tailwind · SASS | [Code](docs/junior/product-list-with-cart/) · [Live](https://josechallenges.netlify.app/junior/product-list-with-cart/dist/) |
| Expenses Chart Component | Svelte · JavaScript | [Code](docs/junior/expenses-chart-component/) · [Live](https://josechallenges.netlify.app/junior/expenses-chart-component/dist/) |

### 🟨 Intermediate

| Project | Stack | Links |
| --- | --- | --- |
| IP Address Tracker | React · TypeScript · Vite · Tailwind · Leaflet · API | [Code](docs/intermediate/ip-address-tracker/) · [Live](https://josechallenges.netlify.app/intermediate/ip-address-tracker/dist/) |
| Space Tourism Website | Svelte · TypeScript · Tailwind | [Code](docs/intermediate/space-tourism/) · [Live](https://josechallenges.netlify.app/intermediate/space-tourism/dist/) |
| Weather App | React · TypeScript · SASS | [Code](docs/intermediate/weather-app/) · [Live](https://josechallenges.netlify.app/intermediate/weather-app/dist/) |
| URL Shortening API | Svelte · TypeScript · Tailwind | [Code](docs/intermediate/url-shortening-api/) · [Live](https://josechallenges.netlify.app/intermediate/url-shortening-api/dist/) |
| Calculator App | Angular · TypeScript | [Code](docs/intermediate/calculator-app/) · [Live](https://josechallenges.netlify.app/intermediate/calculator-app/dist/) |
| Todo App | HTML/CSS · JS | [Code](docs/intermediate/to-do-app/) · [Live](https://josechallenges.netlify.app/intermediate/to-do-app/) *(collaborative)* |

### 🟧 Advanced

| Project | Stack | Links |
| --- | --- | --- |
| Rock, Paper, Scissors | React · TypeScript · Tailwind | [Code](docs/advanced/rock-paper-scissors/) · [Live](https://josechallenges.netlify.app/advanced/rock-paper-scissors/dist/) |
| REST Countries API | React · TypeScript · Tailwind · React Router | [Code](docs/advanced/rest-countries-api/) · [Live](https://josechallenges.netlify.app/advanced/rest-countries-api/dist/) |
| Frontpage Feed Reader | React · TypeScript · SASS · Netlify Functions | [Code](docs/advanced/frontpage-feed-reader/) · [Live](https://josechallenges.netlify.app/advanced/frontpage-feed-reader/dist/) |
| Multi-step Form | Vue · TypeScript · SASS | [Code](docs/advanced/multi-step-form/) · [Live](https://josechallenges.netlify.app/advanced/multi-step-form/dist/) |

> **Known deviation (Multi-step Form):** the design's grey text (`hsl(231, 11%, 63%)`, used for descriptions and "Go Back") has about 2.6:1 contrast on white, below the WCAG AA 4.5:1 for body text. It is kept to match the design.

### 🟥 Guru

| Project | Stack | Links |
| --- | --- | --- |
| Expense Splitter (in progress) | Svelte · TypeScript · Tailwind | [Code](docs/guru/expense-splitter/) · [Live](https://josechallenges.netlify.app/guru/expense-splitter/dist/) |
| Personal Finance App | Svelte · TypeScript · Tailwind | [Code](docs/guru/personal-finance-app/) · [Live](https://josechallenges.netlify.app/guru/personal-finance-app/dist/) |

---

## Repository structure

```
docs/                        # Deployed site root
├── index.html               # Showcase page
├── assets/
│   ├── rawProjectsData.json # Cards shown on the showcase
│   ├── script.js            # Renders the cards per level
│   └── main.min.css         # Compiled from /scss
├── newbie/
├── junior/
├── intermediate/
├── advanced/
└── guru/
scss/                        # Showcase page styles (SASS)
```

Every challenge is a self-contained project with its own `index.html`, CSS and JS: no shared code. Most are static with no build step; build-step projects (e.g. the React typing speed test) keep their source in their folder and commit the production build in its `dist/` subfolder, since Netlify runs no build.

## Running locally

Serve the `docs/` folder with any static server:

```bash
npx serve docs
# or
python -m http.server 8080 -d docs
```

Then open http://localhost:8080 (or the port shown). Some projects use ES modules, so opening files directly with `file://` won't work.

To recompile the showcase styles after editing `scss/`:

```bash
npx sass scss/main.scss docs/assets/main.min.css --style=compressed --no-source-map
```

## Adding a new challenge

1. Create `docs/<level>/<project-name>/` with the solution.
2. Add an entry under the matching level in `docs/assets/rawProjectsData.json`.
3. Add a row to the table above.

## Connect

- Portfolio: [joseriosdev.github.io](https://joseriosdev.github.io/)
- Frontend Mentor: [frontendmentor.io](https://www.frontendmentor.io/)

---

<p align="center"><em>All Glory to Jesus Christ my All</em></p>
