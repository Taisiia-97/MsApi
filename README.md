# GiftNest (MsApi) Documentation

This API provides functionality for user authentication, registration, and management of items. Below is the overview of how to interact with the API and set up the environment.
Swagger documentation is available localhost:3000/swagger-ui/index.html.
Database will be filled, you can you use the user for testing with login: user1@gmail.com and password: Kotekkkkkkkkkk12!

## Live demo

The app runs online on free Render and Aiven services:

- Link: https://giftnest-linr.onrender.com
- API docs (Swagger): https://msapi-backend.onrender.com/swagger-ui/index.html
- Test login: `user1@gmail.com` / `Kotekkkkkkkkkk12!`, or create your own account.
- The backend sleeps after 15 minutes without visits, so the first load can take a few minutes. The app shows a "server is waking up" banner and continues by itself. Everything is fast after that.

Every merge to `master` redeploys the app automatically. Setup details are in `render.yaml` and the Deployment section of `CLAUDE.md`.

## Installation

1. Clone the repository: `git clone https://github.com/Taisiia-97/MsApi.git`
2. Navigate to the project directory: `cd MsApi`
3. Set credentials for your database in application.yml, you need to set username and password.
4. Build the project using clean and build commands.
5. Run the application.
6. Before opening a PR, run `/verify` in Claude Code: it runs the tests and builds, checks the project rules and clicks through the changed screens locally.

## Front-end (Angular)

The `frontend/` folder has the GiftNest Angular app: **Sign in**, **Create account**, **My wishlists** (wish cards, the Share with friends panel, the Add a wish form and an edit dialog) and the public friend page `/w/<token>`, where friends reserve gifts.

1. Start the backend first (it must run on port 3000).
2. Install and start the front-end (needs Node.js 22):
   ```bash
   cd frontend
   npm install
   npm start
   ```
3. Open http://localhost:4200 and sign in with `user1@gmail.com` / `Kotekkkkkkkkkk12!`.

The dev server forwards every `/api/...` call to `http://localhost:3000` (see `frontend/proxy.conf.json`), so the backend needs no CORS settings.
Run the front-end tests with `npm test` inside `frontend/`.

### Design

The first screens followed this early design (then called MS API); the current owner page follows the MS Wishlist design in the project plan. The full design is also available as a PDF: [docs/design/ms-api-frontend-design.pdf](docs/design/ms-api-frontend-design.pdf).

#### Sign in
![Sign in screen](docs/design/1-sign-in.png)

#### Create account
![Create account screen with the live password checklist](docs/design/2-create-account.png)

#### My items
![My items screen with the item list and the Add an item form](docs/design/3-my-items.png)

## Dependencies

- Java 17
- Spring Boot 3
- Spring Security
- JWT
- MySQL and Hibernate
- Liquibase
- Open Api
- Lombok

## Usage

 ## Register a new user http://localhost:3000/register
 ## Example request:
  ```json
{
  "login": "user@domain.com",
  "password": "SomePassword1!"
}
```

## Login and generate token http://localhost:3000/login
## Example request:
  ```json
{
  "login": "user@domain.com",
  "password": "SomePassword1!"
}
```
## Example response:
  ```json
{
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyMjlAZ21haWwuY29tIiwiaWF0IjoxNzQxNDc2NzM2LCJleHAiOjE3NDE0ODAzMzZ9.6zb3F1e-kCmxWyIzYLVGBGA99hCfuv6r6mT1fJS7ZTg"
}
```
## Wishlists

Every user can have several wishlists (for example a birthday and a wedding). Each list has its own title, occasion, date and share link. A user without lists gets an empty "My wishlist" the first time they open `GET /wishlists`. These endpoints need the token as Bearer Authorization.

| Method | Path | Result |
| --- | --- | --- |
| `GET` | `/wishlists` | 200, the user's lists, oldest first, each with `wishCount`, `reservedCount` and `totalPrice` |
| `POST` | `/wishlists` | 201 with the new list. Validation errors: 400 |
| `GET` | `/wishlists/{id}` | 200. Not the user's list: 404 |
| `PUT` | `/wishlists/{id}` | 200 with the updated list. Validation errors: 400; not the user's list: 404 |
| `DELETE` | `/wishlists/{id}` | 204, deletes the list and its wishes. Not the user's list: 404 |
| `POST` | `/wishlists/{id}/share-token` | 200 with a new `shareToken`; the old link stops working. Not the user's list: 404 |

`title` is required (up to 255 characters), `occasion` is optional (up to 100), `eventDate` is an ISO date, and `publicLink` says whether anyone with the link can view the list (default `true`; kept as is on PUT when missing). `surpriseMode` hides from the owner which wishes are reserved (default `false`; kept as is on PUT when missing); in Surprise mode `reservedCount` is `null`.

### Example request (POST and PUT)
```json
{
  "title": "My 30th birthday",
  "occasion": "Birthday",
  "eventDate": "2027-01-12",
  "publicLink": true,
  "surpriseMode": false
}
```

### Example response
```json
{
  "id": "9b2f6c1e-4d1a-4c55-9a51-2f3c8f7d6a10",
  "title": "My 30th birthday",
  "occasion": "Birthday",
  "eventDate": "2027-01-12",
  "shareToken": "k3x9q2m7a1zp",
  "publicLink": true,
  "surpriseMode": false,
  "wishCount": 5,
  "reservedCount": 2,
  "totalPrice": 1856.50,
  "createdAt": "2026-12-08T10:15:00Z"
}
```

## Shared wishlists (public)

`GET /shared/{token}?sort=priority|price|newest` needs no token. It returns the list's `title`, `occasion`, `eventDate` and `items` (id, name, url, price, priority, description, reserved), never the owner's data or who reserved a wish. An unknown token, or a list with `publicLink: false`, returns 404. In the app, the link to share is `<site>/w/<shareToken>`.

## Reservations (public)

Friends reserve a wish on the shared page so nobody buys the same gift twice. They need no account.

| Method | Path | Result |
| --- | --- | --- |
| `POST` | `/shared/{token}/items/{itemId}/reservation` | 201 with `{ "cancelCode": "…" }`. Body `{ "name": "Anna" }` (required, up to 100 characters): 400 otherwise. Unknown or closed link, or the wish is not in this list: 404. Already reserved: 409 |
| `DELETE` | `/shared/{token}/items/{itemId}/reservation` | 204, the wish is free again. Header `X-Cancel-Code` must hold the code from the reservation: 403 otherwise. Unknown link, wish not in the list, or not reserved: 404 |

- The owner sees the name (`reserved`, `reservedBy` on `GET /items`); other friends only see `reserved: true`.
- The cancel code is returned once; only its SHA-256 hash is stored. The app keeps it in the friend's browser (`localStorage`), so a friend can cancel only from the browser they reserved in.
- Editing a wish keeps its reservation. With `surpriseMode` on, `reserved` and `reservedBy` are `null` for the owner.

## Items

All item endpoints need the token as Bearer Authorization (or Authorize in Swagger). Only `name` is required. `description` is the note for friends, `url` must start with `http://` or `https://`, `price` is in zł (0 or more, up to 2 decimals), and `priority` is `MUST_HAVE` or `NICE_TO_HAVE` (default).

| Method | Path | Result |
| --- | --- | --- |
| `GET` | `/items?wishlistId=…&sort=priority\|price\|newest` | 200, the items of one of the user's lists, or of all lists when `wishlistId` is missing. Someone else's list: 404. `priority` (default): Must have first, then newest; `price`: low to high, no price last; `newest`: newest first. Unknown sort: 400 |
| `POST` | `/items` | 204. Goes to `wishlistId`, or to the user's first list when it is missing. Validation errors: 400; someone else's list: 404 |
| `PUT` | `/items/{id}` | 200 with the updated item; a different `wishlistId` moves it. Validation errors: 400; not the user's item or list: 404 |
| `DELETE` | `/items/{id}` | 204. Not the user's item: 404 |

### Example request (POST and PUT)
```json
{
  "name": "Noise-cancelling headphones",
  "url": "https://example-electronics.pl/headphones-x",
  "price": 899.00,
  "priority": "MUST_HAVE",
  "description": "Black, over-ear.",
  "wishlistId": "9b2f6c1e-4d1a-4c55-9a51-2f3c8f7d6a10"
}
```

### Example response (GET returns a list of these, PUT returns one)
```json
{
  "id": "3ee09787-29ea-4adf-8570-28f1999fb17f",
  "wishlistId": "9b2f6c1e-4d1a-4c55-9a51-2f3c8f7d6a10",
  "name": "Noise-cancelling headphones",
  "url": "https://example-electronics.pl/headphones-x",
  "price": 899.00,
  "priority": "MUST_HAVE",
  "description": "Black, over-ear.",
  "reserved": true,
  "reservedBy": "Anna",
  "createdAt": "2026-12-08T10:15:00Z"
}
```



