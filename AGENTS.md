# Repository Guidelines

## Project Structure & Module Organization
This repository is a Vite + React game project. Application code lives in `src/`. Use `src/pages/` for route-level screens such as `Home.jsx` and `Game.jsx`, `src/layout/` for shared layout wrappers, `src/router/` for route definitions, and `src/Components/` for reusable UI pieces. Static assets used by the game are stored under `src/assets/`, while public files such as `public/vite.svg` live in `public/`.

## Build, Test, and Development Commands
Install dependencies with `npm install`.

- `npm run dev` starts the Vite dev server on the network (`vite --host`) for local and mobile testing.
- `npm run build` creates the production bundle in `dist/`.
- `npm run preview` serves the built app locally for a final check.
- `npm run lint` runs ESLint against `src/` and fails on warnings.
- `npm run deploy` publishes `dist/` to GitHub Pages after `predeploy` builds the app.

## Coding Style & Naming Conventions
Use functional React components and ES modules. Existing files use 2-space indentation in some files and semicolon-light JavaScript; keep formatting consistent within the file you touch. Name page and component files in `PascalCase` (`ChooseCharacter.jsx`, `DefaultLayout.jsx`), and use descriptive camelCase for variables, props, and handlers (`selectedCharter`, `navigateToCharacter`). Run `npm run lint` before opening a PR. ESLint rules are defined in `.eslintrc.cjs` with React, hooks, and refresh plugins enabled.

## Testing Guidelines
There is currently no automated test suite configured in `package.json`. Until one is added, verify changes by running `npm run dev`, exercising the main routes in `src/router/router.jsx`, and checking game flow, navigation, and responsive behavior manually. If you add tests later, place them beside the feature or in a dedicated `src/__tests__/` folder and use `*.test.jsx` naming.

## Commit & Pull Request Guidelines
Recent commits use short, plain-language subjects such as `high score added` and `mobile res`. Keep commit messages brief, lowercase, and focused on one change. For pull requests, include a clear summary, note any route or gameplay changes, link related issues if present, and attach screenshots or a short video for UI updates.

## Deployment & Configuration Tips
Routes are currently mounted under `/BhagNarutoBhag/` for GitHub Pages. Preserve that base path when adding links, navigation, or deployment-related configuration.
