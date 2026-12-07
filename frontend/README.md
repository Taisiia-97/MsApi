# MS API front-end

Angular app for the MS API backend: sign in, create an account, list items and add new ones.

## Run

The backend must be running on http://localhost:3000.

```bash
npm install
npm start
```

Open http://localhost:4200. Seeded users: `user1@gmail.com` and `user2@gmail.com`, password `Kotekkkkkkkkkk12!`.

## How it talks to the backend

- The app calls `/api/login`, `/api/register` and `/api/items`. The dev server proxies `/api/*` to `http://localhost:3000/*` (`proxy.conf.json`), so no CORS setup is needed in Spring Boot.
- After sign-in the JWT is kept in `localStorage`. `auth.interceptor.ts` sends it as `Authorization: Bearer …` with item requests and signs the user out on a 401.
- The session timer in the top bar reads the token's `exp` claim; the user is signed out when it expires (after 1 hour).

## Structure

```
src/app/
  core/          auth service, interceptor, guards, items service, password rules, error helpers
  pages/
    sign-in/     Sign in
    register/    Create account (live password checklist)
    items/       My items (list, search, add item)
  shared/logo.ts
  testing/       helpers for unit tests
```

## Tests

```bash
npm test
```
