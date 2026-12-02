# wrapgitup

Your year on GitHub, unwrapped as a story — including the private repos where most of your work actually happens.

- Type a username for a public wrap.
- Connect GitHub (a read-only GitHub App) to include your private repos in your own wrap.
- Stats are computed on the fly. Code is never stored; your GitHub token lives only in an encrypted, httpOnly cookie for up to 8 hours.

## Develop

```bash
npm install
cp .env.example .env.local   # fill it in, see below
npm run dev
```

`/wrap/demo?private=1` always plays with mock data, no keys needed.

## Setup

### 1. Public wraps — `GITHUB_TOKEN`

Create a fine-grained personal access token at github.com/settings/personal-access-tokens with **Public repositories (read-only)** and no other permissions. Put it in `GITHUB_TOKEN`.

### 2. Private wraps — a GitHub App

Create one at github.com/settings/apps/new:

| Setting | Value |
|---|---|
| GitHub App name | `wrapgitup` (its URL slug goes in `GITHUB_APP_SLUG`) |
| Homepage URL | your site, e.g. `http://localhost:3000` |
| Callback URL | `<your site>/api/github/callback` (add both localhost and production) |
| Expire user authorization tokens | on |
| Request user authorization (OAuth) during installation | **on** |
| Webhook | off |
| Repository permissions | **Contents: Read-only**, **Metadata: Read-only** (added automatically) |
| Account permissions | none |
| Where can it be installed | Any account |

Then copy the **Client ID**, generate a **client secret**, and set `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and a random 32+ character `SESSION_SECRET`.

### Flow

`Connect GitHub` → `/api/github/login` → GitHub sign-in → `/api/github/callback`. If the app isn't installed yet the user is sent to pick repos, then back to the callback. The user lands on `/wrap/<their-login>?private=1`. Private data is only ever fetched with the user's own token, for their own login.
