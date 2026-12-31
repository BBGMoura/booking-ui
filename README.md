# Booking UI

Frontend for the booking management system, built with Next.js, React, TypeScript, and Tailwind CSS.

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **UI Components:** Radix UI, shadcn/ui
- **Forms:** React Hook Form + Zod
- **HTTP:** Axios
- **Testing:** Jest, Playwright, Storybook

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

| Command                | Description                             |
| ---------------------- | --------------------------------------- |
| `npm run dev`          | Start dev server with Turbopack         |
| `npm run build`        | Build for production                    |
| `npm run start`        | Start production server                 |
| `npm run lint`         | Run ESLint                              |
| `npm run format`       | Format code with Prettier               |
| `npm run format:check` | Check formatting without changing files |
| `npm test`             | Run Jest unit tests                     |
| `npx playwright test`  | Run Playwright e2e tests                |
| `npm run storybook`    | Start Storybook on port 6006            |

## Asking Claude to act on review comments

Comment `@claude` followed by what you want on a pull request, a review comment or a review. Claude (via `.github/workflows/claude.yml`) pushes changes to that PR's branch and replies. Only comments from BBGMoura are acted on, and it needs the `CLAUDE_CODE_OAUTH_TOKEN`, `WONDERBOT_APP_ID` and `WONDERBOT_APP_PRIVATE_KEY` repo secrets.

## Environment Variables

`.env.example` lists every variable and marks which are `NEXT_PUBLIC_` (build-time and visible to anyone, so never secret) and which are server-only. The full table for both apps is in [CONFIG.md](https://github.com/BBGMoura/booking-system/blob/master/CONFIG.md).

Copy `.env.dev` to `.env.local` and adjust the values if needed:

```bash
cp .env.dev .env.local
```

| Variable              | Description                                                                       |
| --------------------- | --------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | Base URL of the backend API (no trailing slash). The app appends `/api/v1` to it. |

By default this points at the hosted backend. To use a backend running locally, set it to the local address in `.env.local` (Spring Boot defaults to port 8080):

```bash
NEXT_PUBLIC_API_URL=http://localhost:8080
```

Restart the dev server after changing `.env.local`. The backend must allow `http://localhost:3000` as a CORS origin.

## Deployment

- **Dev:** [`render.yaml`](render.yaml) is a Render Blueprint describing the UI service (`booking-ui`) in the dev workspace: build and start commands, auto-deploy on commit to `main`, and automatic PR previews. Merging to `main` deploys to dev.
- **Production:** auto-deploy is off. After each merge, the **CI** run waits at **Deploy to production**. Approve it (**Review deployments**) to deploy that commit through `RENDER_DEPLOY_HOOK_UI_PROD`. To roll back, run the **Promote to production** workflow with an older SHA.
- **Blueprints:** [`render.prod-ui.yaml`](render.prod-ui.yaml) describes the production UI (`portal.acsdance.uk`). Connect it in the Booking Portal Prod UI workspace using the Blueprint Path field. A resource can be managed by only one Blueprint, so `render.yaml` stays connected in the dev workspace only. The backend Blueprints are in the booking-system repo.

Changing `NEXT_PUBLIC_API_URL` needs a redeploy, because it's baked in at build time. For secrets, rollback and what to check after a deploy, see [RUNBOOK.md](https://github.com/BBGMoura/booking-system/blob/master/RUNBOOK.md) in booking-system.
