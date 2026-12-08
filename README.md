# MS API Documentation

This API provides functionality for user authentication, registration, and management of items. Below is the overview of how to interact with the API and set up the environment.
Swagger documentation is available localhost:3000/swagger-ui/index.html.
Database will be filled, you can you use the user for testing with login: user1@gmail.com and password: Kotekkkkkkkkkk12!

## Live demo

The app runs online on free Render and Aiven services:

- Link: https://msapi-frontend.onrender.com
- API docs (Swagger): https://msapi-backend.onrender.com/swagger-ui/index.html
- Test login: `user1@gmail.com` / `Kotekkkkkkkkkk12!`, or create your own account.
- The backend sleeps after 15 minutes without visits, so the first sign-in can take about a minute. Everything is fast after that.

Every merge to `master` redeploys the app automatically. Setup details are in `render.yaml` and the Deployment section of `CLAUDE.md`.

## Installation

1. Clone the repository: `git clone https://github.com/Taisiia-97/MsApi.git`
2. Navigate to the project directory: `cd MsApi`
3. Set credentials for your database in application.yml, you need to set username and password.
4. Build the project using clean and build commands.
5. Run the application.

## Front-end (Angular)

The `frontend/` folder has an Angular app with three screens: **Sign in**, **Create account** and **My items**.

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

The front-end follows this design. The full design is also available as a PDF: [docs/design/ms-api-frontend-design.pdf](docs/design/ms-api-frontend-design.pdf).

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
## Create a new item http://localhost:3000/items using POST method and use token for Bearer Authorization or add Authorize in swagger and put your token
 ## Example request:
  ```json
{
  "name": "My item",
  "description": "My item description"
}
```
## Get all items for user http://localhost:3000/items using GET method and use token for Bearer Authorization or add Authorize in swagger and put your token
## Example response:
  ```json
[
  {
    "id": "3ee09787-29ea-4adf-8570-28f1999fb17f",
    "name": "My item",
    "description": "My item description"
  }
]
```



