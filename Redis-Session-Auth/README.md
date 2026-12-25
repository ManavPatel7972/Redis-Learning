# Redis Session Authentication (Node.js + Express)

A beginner-friendly demonstration of **server-side session authentication** using Express, `express-session`, Redis, and `connect-redis`.

> **Important:** This is a learning project. The demo user list is stored in a JavaScript array, so registered users disappear when the Node.js process restarts. In a real application, store users in a persistent database. Redis stores the login sessions, not the permanent user accounts.

## 1. What this project demonstrates

- Register a demo user with a bcrypt-hashed password.
- Log in and create a server-side session.
- Store session data in Redis using `connect-redis`.
- Send the browser a signed session-ID cookie (`connect.sid`).
- Protect a dashboard route with authentication middleware.
- Read the current user with `GET /auth/me`.
- Log out by deleting the server-side session and clearing the cookie.
- Configure session expiration using a cookie lifetime and Redis TTL.
- Run **Redis only** with Docker Compose; run Express directly with Node.js.

## 2. Architecture

### Request and session flow

```mermaid
flowchart TD
    A[Browser or Postman] -->|POST /auth/login| B[Express API]
    B --> C[Find user and verify bcrypt password]
    C -->|Valid credentials| D[Create / regenerate session]
    D --> E[connect-redis]
    E --> F[(Redis)]
    D -->|Set-Cookie: connect.sid| A
    A -->|Next request with cookie| B
    B --> G[Read session using session ID]
    G <--> F
    G --> H{Authenticated session?}
    H -->|Yes| I[Protected route responds]
    H -->|No| J[401 Unauthorized]
```

### Components

```text
                 Your computer
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  Browser / Postman                                      │
│       │ HTTP :3000                                      │
│       ▼                                                 │
│  Node.js + Express (npm run dev)                         │
│       │                                                 │
│       ├── express-session: reads/writes session         │
│       │                                                 │
│       └── connect-redis: Redis session-store adapter    │
│                    │                                    │
└────────────────────┼────────────────────────────────────┘
                     │ redis://localhost:6379
                     ▼
              ┌───────────────┐
              │ Redis Docker  │
              │ container     │
              │ port 6379     │
              └───────┬───────┘
                      │
                      ▼
              Docker volume
              redis_session_data
```

**Why `localhost`?** Express runs on your computer, outside Docker. Docker publishes Redis port `6379` to the host, so Express connects to `redis://localhost:6379`. If Express were also inside the same Compose network, it would use `redis://redis:6379` instead.

## 3. How session authentication works

A session is server-side data associated with a session ID.

1. The user submits email and password to `POST /auth/login`.
2. Express finds the user and verifies the password with bcrypt.
3. Express regenerates the session ID after successful authentication.
4. The user information (excluding the password) is placed in `req.session.user`.
5. `express-session` asks `connect-redis` to save the session in Redis.
6. The browser receives a cookie named `connect.sid`. The cookie contains the signed session identifier, not the user's password or full profile.
7. On later requests, the browser sends that cookie automatically.
8. `express-session` reads the session ID and retrieves the session from Redis.
9. The authentication middleware checks `req.session.user`.
10. On logout, the server destroys the Redis session and clears the browser cookie.

### Example Redis session key

The configured prefix is `session:`. Redis keys look similar to:

```text
session:<session-id>
```

The value is serialized session data. Do not share real session IDs or cookie values: they act like credentials.

### Cookie vs Redis session

| Item | Where it lives | Purpose |
|---|---|---|
| `connect.sid` cookie | Browser/Postman cookie jar | Carries the session identifier |
| Session record | Redis | Stores server-side session data |
| `SESSION_SECRET` | Server environment | Signs the session cookie |
| User account | In this demo, memory; in production, a database | Stores permanent account credentials/profile |

The cookie is marked `HttpOnly`, so browser JavaScript cannot read it. `SameSite=Lax` is used as a reasonable local-demo default. In production, serve the app over HTTPS and set `secure: true`. If behind a reverse proxy, configure Express `trust proxy` appropriately before relying on secure cookies.

## 4. Requirements

- Node.js 20 or later recommended.
- npm.
- Docker Desktop (or Docker Engine) with Docker Compose.
- Postman or another HTTP client.

Check installations:

```bash
node --version
npm --version
docker --version
docker compose version
```

## 5. Setup

### Step 1 — Extract and enter the project

```bash
cd redis-session-auth
```

### Step 2 — Install Node dependencies

```bash
npm install
```

### Step 3 — Create `.env`

Copy `.env.example` to `.env`.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

Change `SESSION_SECRET` to a long, random secret. Keep `.env` private and never commit it.

Example `.env`:

```env
PORT=3000
REDIS_URL=redis://localhost:6379
SESSION_SECRET=use-a-long-random-secret-value-here
SESSION_MAX_AGE_MS=1800000
NODE_ENV=development
```

`SESSION_MAX_AGE_MS=1800000` means 30 minutes (milliseconds).

## 6. Start Redis only with Docker Compose

This Compose file intentionally defines **only the Redis service**. It does not build or start Express.

```bash
docker compose up -d
```

Check the container:

```bash
docker compose ps
```

Check Redis health:

```bash
docker compose exec redis redis-cli ping
```

Expected:

```text
PONG
```

Redis is published on `localhost:6379`. The named volume `redis_session_data` keeps Redis persistence files when the container is recreated.

Useful commands:

```bash
# Redis logs
docker compose logs -f redis

# Open Redis CLI
docker compose exec redis redis-cli

# Stop and remove the Redis container/network (keeps named volume)
docker compose down

# WARNING: also deletes the named volume and its stored data
docker compose down -v
```

## 7. Start Express separately

Open a second terminal in the project folder:

```bash
npm run dev
```

Expected startup output:

```text
Redis connected successfully.
Express server running at http://localhost:3000
```

The two processes are separate:

- `docker compose up -d` starts Redis.
- `npm run dev` starts Express.

Open `http://localhost:3000` or check `http://localhost:3000/health`.

## 8. API endpoints

All request bodies should use JSON (`Content-Type: application/json`).

| Method | Endpoint | Login required? | Purpose |
|---|---|---:|---|
| GET | `/` | No | API information |
| GET | `/health` | No | Express and Redis status |
| POST | `/auth/register` | No | Register a demo user |
| POST | `/auth/login` | No | Verify credentials and create session |
| GET | `/auth/me` | Yes | Return current session user |
| POST | `/auth/logout` | No | Destroy session and clear cookie |
| GET | `/dashboard` | Yes | Example protected endpoint |

### Test 1 — Register a user

`POST http://localhost:3000/auth/register`

```json
{
  "name": "Asha",
  "email": "asha@example.com",
  "password": "secret123"
}
```

Expected status: `201 Created`.

### Test 2 — Log in

A demo account is preloaded:

`POST http://localhost:3000/auth/login`

```json
{
  "email": "manav@gmail.com",
  "password": "123456"
}
```

Expected response:

```json
{
  "message": "Login successful.",
  "user": {
    "id": 1,
    "name": "Manav",
    "email": "manav@gmail.com"
  }
}
```

The response also sets the `connect.sid` cookie. Postman should retain cookies for `localhost`. If using a different HTTP client, make sure it stores and sends cookies.

### Test 3 — Open the protected dashboard

`GET http://localhost:3000/dashboard`

Send the same cookie jar used for login. Expected response:

```json
{
  "message": "Welcome, Manav!",
  "user": {
    "id": 1,
    "name": "Manav",
    "email": "manav@gmail.com"
  }
}
```

Without a valid session cookie, the endpoint returns `401 Unauthorized`.

### Test 4 — Check the current user

`GET http://localhost:3000/auth/me`

With the login cookie, this returns the current user.

### Test 5 — Log out

`POST http://localhost:3000/auth/logout`

The server destroys the session in Redis and clears the `connect.sid` cookie. Try `/dashboard` again: it should return `401 Unauthorized`.

## 9. Inspect sessions in Redis

Open Redis CLI:

```bash
docker compose exec redis redis-cli
```

Find session keys:

```redis
SCAN 0 MATCH session:* COUNT 100
```

Check a session's remaining lifetime:

```redis
TTL session:<session-id>
```

The exact session ID is generated dynamically. Use the key returned by `SCAN`; do not publish or share the ID.

After logout, the corresponding session key should be gone. Session records also expire automatically according to the configured cookie/session lifetime.

## 10. Important code concepts

### `express-session`

Middleware that reads the session cookie, loads the associated session, makes it available as `req.session`, and saves changes.

### `connect-redis`

An adapter that makes Redis the session store instead of Express's default in-memory store.

### `req.session.user`

The authenticated user's safe profile data stored in the session. Passwords must never be placed in the session.

### `req.session.regenerate()`

Creates a fresh session ID after login. This helps defend against session-fixation attacks.

### `req.session.destroy()`

Destroys the server-side session. Clearing the cookie alone is not enough; the Redis session must also be removed.

### `HttpOnly`

Prevents client-side JavaScript from reading the session cookie. It does not replace HTTPS or CSRF protection.

## 11. Common problems

### `getaddrinfo ENOTFOUND redis`

Your Express process is running on the host, so `.env` should contain:

```env
REDIS_URL=redis://localhost:6379
```

Use `redis://redis:6379` only when Express itself runs inside the Compose network.

### `ECONNREFUSED 127.0.0.1:6379`

Redis may not be running or its port may not be published.

```bash
docker compose up -d
docker compose ps
docker compose logs redis
```

### Dashboard returns 401 immediately after login

- Use the same Postman cookie jar for login and dashboard requests.
- Make sure cookies are enabled and the host is consistently `localhost`.
- Do not switch between `localhost` and `127.0.0.1`; cookies are host-specific.
- Check that Redis is healthy and that the session store is configured.

### `connect.sid` cookie is not retained

Check the response's `Set-Cookie` header and your client's cookie settings. For local HTTP development, `secure` must be `false`. For production HTTPS, set it to `true`.

### Registered user disappears after restart

Expected in this demo: users are stored in a JavaScript array. Connect a persistent database for real registration. Redis is being used for sessions in this project.

## 12. Production checklist

This repository is a teaching example, not a production-ready authentication service. Before real deployment:

- Store users in a persistent database and enforce a unique email constraint.
- Use a long random `SESSION_SECRET` from a secret manager/environment.
- Use HTTPS and secure cookies (`secure: true`).
- Configure `trust proxy` correctly when behind a trusted reverse proxy.
- Add CSRF protection for cookie-authenticated state-changing requests.
- Add login rate limiting, account lockout controls where appropriate, and input validation.
- Use generic login errors and avoid logging passwords, cookies, or session IDs.
- Configure session idle/absolute lifetime policies to match your security requirements.
- Restrict Redis network access and use authentication/TLS where appropriate.
- Back up and monitor infrastructure according to your deployment requirements.

## 13. Learning exercises

1. Change session lifetime to 10 minutes (`600000` milliseconds).
2. Add a protected `GET /profile` route.
3. Add a protected `POST /auth/logout-all` only after designing a safe per-user session index.
4. Replace the in-memory user array with MongoDB or MySQL.
5. Run two Express instances against the same Redis server and verify that a session created through one instance works on the other (use separate ports and a shared cookie jar).

## 14. Project workflow summary

```text
1. Install packages
       |
2. Copy .env.example to .env
       |
3. docker compose up -d
       |
4. Verify Redis with PING
       |
5. npm run dev
       |
6. Register / Login through Postman
       |
7. Browser/Postman stores connect.sid cookie
       |
8. Call protected endpoint with cookie
       |
9. Express loads session from Redis
       |
10. Logout destroys Redis session
```

**Key takeaway:** The browser stores the session identifier; Redis stores the actual server-side session data. This allows multiple Express application instances to share session state.
