# vigilcloud-frontend

Next.js web application. Its UI components started from
[shadcn-admin](https://github.com/satnaing/shadcn-admin) (MIT, see `LICENSE`).

Part of VigilCloud: [Getting started](https://github.com/vivekdarshan/vigilcloud-api/blob/main/docs/getting-started.md) · [Architecture](https://github.com/vivekdarshan/vigilcloud-api/blob/main/docs/architecture.md) · [Deployment](https://github.com/vivekdarshan/vigilcloud-api/blob/main/docs/deployment.md) · [Roadmap](https://github.com/vivekdarshan/vigilcloud-api/blob/main/docs/roadmap.md)

```
src/app/                 routes only
src/features/            the screens: auth, shell, dashboard, findings, accounts, assets
src/lib/api/             API client, session, queries, types generated from the API
src/components/ui/       shadcn/ui
src/components/common/   shared pieces: badges, page headings, empty states
```

```powershell
pnpm dev
pnpm lint
pnpm typecheck
pnpm build
pnpm api:types
```

`NEXT_PUBLIC_API_URL` sets the API address, and is fixed at build time. The default
is `http://localhost:8000/api/v1`.

The access token stays in memory. An HttpOnly cookie restores the session after a
reload, so the web app and API must share a site, such as `app.example.com` and
`api.example.com`. Hiding a button is only cosmetic: the API checks every permission.
