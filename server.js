import express from "express";
import dotenv from "dotenv";

import redisClient from "./config/redis.js";
import studentRoutes from "./routes/studentRoutes.js";

dotenv.config();

const app = express();

app.use(express.json());

app.use("/students", studentRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "Redis Caching API is running!",
  });
});

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    redis: redisClient.isReady ? "Connected" : "Disconnected",
  });
});

async function startServer() {
  try {
    await redisClient.connect();

    console.log("Redis Connected Successfully!");

    const PORT = process.env.PORT || 3000;

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server Startup Error:", error);

    process.exit(1);
  }
}

startServer();
