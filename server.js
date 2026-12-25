import "dotenv/config";
import express from "express";
import redisClient from "./config/redis.js";
import studentRoutes from "./routes/studentRoutes.js";

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Redis Express API is running!",
        endpoints: {
            students: "/students"
        }
    });
});

app.get("/health", async (req, res) => {
    try {
        const redisStatus = await redisClient.ping();
        res.status(200).json({
            status: "ok",
            redis: redisStatus
        });
    } catch {
        res.status(503).json({
            status: "unavailable",
            redis: "disconnected"
        });
    }
});

app.use("/students", studentRoutes);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
    try {
        await redisClient.connect();
        console.log("Redis connected successfully!");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Server startup error:", error);
        if (redisClient.isOpen) {
            await redisClient.quit();
        }
        process.exit(1);
    }
}

async function shutdown() {
    console.log("\nShutting down...");
    if (redisClient.isOpen) {
        await redisClient.quit();
    }
    process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startServer();
