---
name: verify
description: Verify changes in MsApi/GiftNest before a commit or PR - run backend and frontend tests and builds, check the CLAUDE.md rules on the changed files, then run the app locally and click through the changed screens. Use when asked to verify, check or test changes, or before opening a PR.
---

# Verify changes

Check the current changes and report what passes and what fails. **Do not fix anything** while verifying: report first, then ask whether to fix the failures.

Never commit, push or open a PR from this skill. Never type credentials on any site other than localhost.

## 1. Find the changes

```bash
git status --short
git diff --name-only master...HEAD
```

Take both lists together (committed on the branch plus uncommitted, untracked included). Sort the files into groups:

| Group | Paths |
|---|---|
| Backend | `src/main/java/**`, `src/test/**`, `pom.xml`, `src/main/resources/application*.yml` |
| Database | `src/main/resources/db/changelog/**` |
| Frontend | `frontend/**` |
| Docs | `README.md`, `CLAUDE.md`, `frontend/README.md` |
| Deployment | `render.yaml`, `Dockerfile` |

No changes at all → say so and stop. A group with no changes is reported as "skipped: no changes".

## 2. Backend checks (if Backend or Database changed)

Run in the background (it takes a few minutes) and wait for the notification:

```bash
mvn -q test
```

- Report each failed test with its class, method and the first lines of the error.
- `ApiMsApplicationTests` needs a running local MySQL. If it fails only because MySQL is not reachable (connection refused / communications link failure), report it as "skipped: no MySQL", not as a failure of the change.

## 3. Frontend checks (if Frontend changed)

In `frontend/`:

```bash
npx prettier --check <changed files under frontend/, paths relative to frontend/>
npm test -- --watch=false
npm run build
```

Report Prettier files that need formatting, failed specs, and build errors or budget warnings.

## 4. CLAUDE.md rules (on the changed files only)

Read the diff (`git diff master -- <file>`, and the file itself for untracked files) and check:

- **Liquibase**: in `db.changelog-master.xml` only new `<changeSet>` blocks are added. Any edited or removed line inside an existing changeSet is a **failure**. A new changeSet uses the next id after the last existing one.
- **Swagger**: every new or changed handler method in `controller/` has `@Operation(description = ...)` and `@ApiResponses`. The documented codes cover the success code (matching `@ResponseStatus`), `400` for request bodies with validation, `401` for protected endpoints, and `403` / `404` for exceptions the service can throw (see `AdviceController`). JSON bodies use `@Content` with `@Schema(implementation = ...)` and an `@ExampleObject`. Compare with `ItemController`.
- **Security**: a new public endpoint is added to `permitAll()` in `SecurityConfig`; no other path is opened.
- **README**: if endpoints were added or changed, `README.md` documents them.
- **Secrets**: the diff adds no passwords, API keys, tokens or JWT secrets. Values from `application.yml` are not copied elsewhere; secrets in `render.yaml` stay `sync: false`.
- **Package name**: `securiy` is not renamed.

Report each broken rule with the file and line.

## 5. Run the app (if Backend or Frontend changed)

1. If `.claude/launch.json` is missing, create it (it stays untracked):
   ```json
   {
     "version": "0.0.1",
     "configurations": [
       { "name": "backend", "runtimeExecutable": "mvn", "runtimeArgs": ["spring-boot:run"], "port": 3000 },
       { "name": "frontend", "runtimeExecutable": "npm", "runtimeArgs": ["--prefix", "frontend", "start"], "port": 4200 }
     ]
   }
   ```
2. Start `backend` and `frontend` with `preview_start`. The backend needs local MySQL; if it does not start, report "skipped: backend did not start" with the error from `preview_logs`.
3. Open http://localhost:4200 and sign in with the seed test user from `README.md` (localhost only).
4. Open the screens the diff touches and do each changed action once (for example add, edit or delete a wish, share a list, reserve on `/w/<token>`). For a backend-only change, call the changed endpoint through the app or Swagger UI at http://localhost:3000/swagger-ui/index.html.
5. Check `read_console_messages` (errors) and `read_network_requests` (4xx/5xx that the action should not cause).
6. If styles changed, also check a 375 px wide window (`resize_window` preset `mobile`), then reset to `desktop`.
7. Delete any test data you created, then stop both servers with `preview_stop`.

## 6. Report

Give a short table, then the details:

| Check | Result |
|---|---|
| Backend tests | pass / fail / skipped (why) |
| Frontend format, tests, build | ... |
| Liquibase, Swagger, Security, README, Secrets | ... |
| App click-through | ... |

For each failure: the file and line, what is wrong, and the suggested fix. Then ask whether to fix the failures.
