import dotenv from "dotenv";
dotenv.config();

import express from "express";
import session from "express-session";
import { RedisStore } from "connect-redis";

import redisClient from "./config/redis.js";
import authRoutes from "./routes/authRoutes.js";
import { isAuthenticated } from "./middleware/authMiddleware.js";

const app = express();

app.disable("x-powered-by");
app.use(express.json());

const sessionMaxAge = Number(process.env.SESSION_MAX_AGE_MS) || 30 * 60 * 1000;

app.use(
  session({
    name: "connect.sid",
    store: new RedisStore({
      client: redisClient,
      prefix: "session:"
    }),
    secret: process.env.SESSION_SECRET || "development-only-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: sessionMaxAge
    }
  })
);

app.get("/", (req, res) => {
  res.json({
    message: "Redis Session Authentication API",
    endpoints: {
      register: "POST /auth/register",
      login: "POST /auth/login",
      me: "GET /auth/me",
      logout: "POST /auth/logout",
      dashboard: "GET /dashboard"
    }
  });
});

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    redis: redisClient.isReady ? "connected" : "disconnected"
  });
});

app.use("/auth", authRoutes);

app.get("/dashboard", isAuthenticated, (req, res) => {
  res.json({
    message: `Welcome, ${req.session.user.name}!`,
    user: req.session.user
  });
});

// Central error handler
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);

  return res.status(500).json({
    message: "Internal server error."
  });
});

let server;

async function startServer() {
  try {
    await redisClient.connect();
    console.log("Redis connected successfully.");

    const port = Number(process.env.PORT) || 3000;
    server = app.listen(port, () => {
      console.log(`Express server running at http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Unable to start application:", error);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down...`);

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  if (redisClient.isOpen) {
    await redisClient.quit();
  }

  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
