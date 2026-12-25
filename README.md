# Redis + Express.js Student Management API

A beginner-friendly REST API built with Node.js, Express.js and Redis. Docker Compose starts both the API and Redis, and a named volume keeps Redis data between container restarts/recreations.

## Project structure

```text
redis-express-api/
├── config/
│   └── redis.js
├── routes/
│   └── studentRoutes.js
├── .env
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── package.json
├── README.md
└── server.js
```

## Requirements

- Docker Desktop (or Docker Engine with the Compose plugin)
- Optional for running without Docker: Node.js 20+

## Run the complete project with Docker Compose

Open a terminal in this project folder and run:

```bash
docker compose up --build -d
```

Check the containers:

```bash
docker compose ps
```

View API logs:

```bash
docker compose logs -f api
```

View Redis logs:

```bash
docker compose logs -f redis
```

The API is available at:

- http://localhost:3000
- Health check: http://localhost:3000/health

Redis is exposed on localhost port `6379` for CLI/testing. Inside Docker Compose, the API connects to Redis using the service hostname `redis`, not `localhost`.

## Test with Postman

### 1. Create a student

`POST http://localhost:3000/students`

Body → raw → JSON:

```json
{
  "id": "101",
  "name": "Manav",
  "email": "manav@gmail.com",
  "course": "B.Tech CSE"
}
```

### 2. Get all students

`GET http://localhost:3000/students`

### 3. Get student by ID

`GET http://localhost:3000/students/101`

### 4. Update a student

`PUT http://localhost:3000/students/101`

Body → raw → JSON:

```json
{
  "name": "Manav Delvadiya",
  "email": "manav@example.com",
  "course": "Computer Engineering"
}
```

### 5. Delete a student

`DELETE http://localhost:3000/students/101`

## Verify data directly in Redis

Open a Redis CLI inside the Redis container:

```bash
docker compose exec redis redis-cli
```

Then run:

```redis
PING
HGETALL student:101
KEYS student:*
```

Exit Redis CLI:

```redis
EXIT
```

## Stop the project

Stop and remove containers, but keep the named volume:

```bash
docker compose down
```

Start again:

```bash
docker compose up -d
```

The `redis_data` volume preserves Redis data when containers are removed and recreated.

**Warning:** The following command also deletes the persistent Redis volume and its data. Use it only when you intentionally want a clean database:

```bash
docker compose down -v
```

## Run locally without Docker for the API

You still need a Redis server available at the URL in `.env`. For a local Redis server, set:

```env
PORT=3000
REDIS_URL=redis://localhost:6379
```

Then run:

```bash
npm install
npm run dev
```

When running the API inside Docker Compose, the compose configuration sets `REDIS_URL=redis://redis:6379` automatically.

## API summary

| Method | Endpoint | Description |
|---|---|---|
| POST | `/students` | Create a student |
| GET | `/students` | Get all students |
| GET | `/students/:id` | Get a student |
| PUT | `/students/:id` | Update a student |
| DELETE | `/students/:id` | Delete a student |

## Learning notes

- Student records are stored as Redis Hashes with keys such as `student:101`.
- This is a learning/demo project. The list endpoint uses `KEYS student:*`, which is suitable only for a small dataset; use cursor-based `SCAN` for a large production keyspace.
- Redis persistence is enabled with AOF (`--appendonly yes`) and data is stored in the `redis_data` Docker volume.
- The Redis port is published to the host for learning and local inspection. For production, avoid exposing Redis publicly and configure authentication/network restrictions.
