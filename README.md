# Kshetrify admin

The admin panel for the Kshetrify app: festivals, temples, daily highlights, status posts, notifications, app text, app
versions, legal documents and help.
Next.js, React, TypeScript, Tailwind CSS and Redux Toolkit Query.

## Run it

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no backend set, it runs on sample data and the sign-in page shows a dummy email
and password. Changes stay in your browser.

## Connect the backend

1. Copy `.env.example` to `.env.local` and set `API_BASE_URL`, ending in `/v1`.
2. Restart. The dummy sign-in stops working, and admins sign in with the account made on the backend
   (`npm run admin:create` there).

On a host such as Vercel, set `API_BASE_URL` as an environment variable. No code changes are needed.

## How it is put together

| Folder | What is in it |
| --- | --- |
| `src/api/index.ts` | Every backend call, and the switch between backend and sample data |
| `src/features/*` | One folder per screen |
| `src/components` | Buttons, forms, dialogs and the page frame |
| `src/lib/demo` | Sample data, behaving like the backend |
| `src/app/api` | Sign-in and the pass-through to the backend. Tokens stay in cookies that scripts cannot read |

To add a screen: add its calls in `src/api/index.ts`, allow the first part of their path in
`src/app/api/backend/[...path]/route.ts`, then add a folder in `src/features` and a page in `src/app/(admin)`.

All times are shown and entered in Indian time.

## Backend gaps

The panel works around these. Each can be removed from the panel once the backend supports it.

- **Listing hidden and scheduled posts, hidden temples, and sent notifications.** The panel remembers the ones saved from the same browser
  (`src/store/shelf.ts`).
- **Image upload.** Images are set by web address or by the name of a stored image.
- **Phone alerts at a later time.** The backend sends alerts immediately, so scheduled notifications go without one.
- **Daily highlights in the app.** The backend stores them, but the app's Home screen does not load them yet.
- **Consent setting of a legal document.** The backend does not say whether a document asks people to accept it, so the panel
  offers "Leave as it is".
- **User numbers.** There is nothing to read them from, so the dashboard does not show any.
