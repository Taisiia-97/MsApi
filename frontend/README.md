# GiftNest front-end

Angular app for GiftNest (the MsApi backend): sign in, create an account, manage wishlists and wishes, share a list, and the public friend page where friends reserve gifts.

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
    items/       My wishlists (lists, wishes, share panel, add and edit forms)
    shared/      Public friend page /w/:token (reserve and cancel)
  shared/        logo and the wish card used by both pages
  testing/       helpers for unit tests
```

## Tests

```bash
npm test
```
