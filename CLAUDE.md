# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Overview

- **Backend**: Spring Boot 3.4 / Java 17 REST API with JWT auth, users, wishlists and items (wishes). Runs on port **3000**.
- **Frontend**: Angular 22 app in `frontend/` (Sign in, Create account, My wishlists, and the public friend page `/w/:token`). Runs on port **4200**.
- Swagger UI: http://localhost:3000/swagger-ui/index.html
- Seed test user: `user1@gmail.com` (password in `README.md`).

## Commands

Backend (repo root). Use an installed `mvn`: `mvnw` is present but `.mvn/wrapper/` is missing, so the wrapper does not start.

```bash
mvn clean install                      # build + tests
mvn spring-boot:run                    # run API on :3000 (needs MySQL)
mvn test                               # all backend tests
mvn test -Dtest=ItemServiceTest        # single test class
```

Frontend (`frontend/`, Node 22):

```bash
npm install
npm start          # ng serve on :4200, proxies /api/* to :3000
npm test           # Vitest + jsdom
npm run build
```

Prettier is configured for the frontend.

Before a PR, run `/verify` (project skill in `.claude/skills/verify/`): backend and frontend tests and builds, the CLAUDE.md rules on the changed files, and a local click-through of the changed screens.

## Architecture

Backend package `com.example.taisiia.ms`:

- `controller` – `LoginController`, `RegisterUserController`, `ItemController`, `WishlistController`, `SharedWishlistController` (public `/shared/{token}` and `/shared/{token}/items/{itemId}/reservation` to reserve and cancel); `AdviceController` maps exceptions to `ErrorDto` / `FieldErrorDto`.
- `service` – business logic (`LoginService`, `UserService`, `ItemService`, `WishlistService`, `SharedWishlistService`, `ReservationService`; `CurrentUserService` gives the signed-in user).
- `repository` – Spring Data JPA repositories.
- `domain/dao` – JPA entities (`User`, `Item`); `domain/dto` – request/response DTOs.
- `config` – `SecurityConfig`, `SwaggerConfig`.
- `securiy` – `JwtAuthorizationFilter`, `UserDetailsServiceImpl`.

Auth: `/login`, `/register`, `/shared/**` and the Swagger paths are public (`permitAll()` in `SecurityConfig`); every other request needs `Authorization: Bearer <jwt>`. Sessions are stateless, passwords use BCrypt(12), and the HMAC signing key comes from `jwt.secret`.

Frontend: standalone components with lazy routes in `frontend/src/app/app.routes.ts` (`sign-in`, `register`, `items`, and `w/:token` without the auth guard). `core/` holds the auth service, guards, HTTP interceptor (adds the JWT to `/api/items` and `/api/wishlists` only) and the items, wishlists and shared services; `server-wake.interceptor.ts` and `server-status.ts` drive the "server is waking up" banner (`shared/waking-banner.ts`) and repeat `GET`s and sign-in while the backend is unreachable; `my-reservations.ts` keeps friends' cancel codes in `localStorage`. `shared/` has the GiftNest `logo` and `wish-card` (used by the owner and friend pages, which project their status line and buttons into it); `pages/items/` has `list-details` (list header), `share-panel` and `wish-form` (Add card and edit dialog). The dev proxy (`frontend/proxy.conf.json`) rewrites `/api/*` to `http://localhost:3000/*`, so the backend needs no CORS config.

## Database

- MySQL at `localhost:3306/ms` (created automatically). Hibernate `ddl-auto: none`.
- Schema is owned by Liquibase: `src/main/resources/db/changelog/db.changelog-master.xml`.
- **Never edit an existing changeSet** — append a new one with the next id.
- UUID ids are stored as `BINARY(16)`.

## Deployment

- Online on free plans: Render static site `giftnest` (Angular, the link to share: https://giftnest-linr.onrender.com), Render web service `msapi-backend` (built from the root `Dockerfile`), Aiven MySQL. Both Render services are defined in `render.yaml` and redeploy on every merge to `master`.
- The static site rewrites `/api/*` to the backend (same as `proxy.conf.json` locally) and `/*` to `index.html`.
- `application.yml` reads `PORT`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `SHOW_SQL`; its defaults are the local values. Production secrets live only in Render (`sync: false`), never in the repo.
- Liquibase SQL is MySQL-specific (`UNHEX`), so the online database must stay MySQL.
- The image build skips tests (`ApiMsApplicationTests` needs a real MySQL); run `mvn test` locally before merging.

## Tests

- Backend: JUnit 5, Mockito, spring-security-test. `src/test/resources/application-test.yml` uses H2 in memory with Liquibase disabled.
- Frontend: Vitest specs next to the code (`*.spec.ts`), helpers in `frontend/src/app/testing/`.

## Swagger documentation (required for every controller)

Every controller endpoint, new or changed, must be documented with springdoc/OpenAPI annotations. Use `ItemController` as the reference:

- `@Operation(description = "...")` on each handler method.
- `@ApiResponses({...})` listing **every** status code the endpoint can return: the success code, `400` for validation errors (`ErrorDto` / `FieldErrorDto`), `401` for protected endpoints, and `403` / `404` where relevant.
- For JSON bodies: `@Content(mediaType = MediaType.APPLICATION_JSON_VALUE, schema = @Schema(implementation = SomeDto.class), examples = @ExampleObject(...))` with a realistic example.
- Documented status codes must match the actual `@ResponseStatus`.
- Public endpoints must also be added to `permitAll()` in `SecurityConfig`. Protected endpoints use the global `BearerAuth` scheme from `SwaggerConfig`; no per-endpoint setup is needed.
- After adding an endpoint, check it shows correctly at `/swagger-ui/index.html`.

## Conventions and gotchas

- The package is spelled `securiy` — keep it; don't rename it as a side change.
- Lombok is used for entities, DTOs and constructor injection (`@RequiredArgsConstructor` / `@AllArgsConstructor`).
- `bin/` and `target/` are build output — ignore them.
- `application.yml` holds local DB credentials and the JWT secret — don't copy them elsewhere or add new secrets to the repo.
- Keep `README.md` in sync when endpoints change.
