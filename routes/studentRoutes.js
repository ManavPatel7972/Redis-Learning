import express from "express";
import redisClient from "../config/redis.js";

const router = express.Router();
const STUDENT_KEY_PREFIX = "student:";

// CREATE STUDENT
router.post("/", async (req, res) => {
    try {
        const { id, name, email, course } = req.body;

        if (!id || !name || !email || !course) {
            return res.status(400).json({
                message: "id, name, email and course are required"
            });
        }

        const key = `${STUDENT_KEY_PREFIX}${id}`;
        const exists = await redisClient.exists(key);

        if (exists) {
            return res.status(409).json({
                message: "Student already exists"
            });
        }

        await redisClient.hSet(key, {
            id: String(id),
            name: String(name),
            email: String(email),
            course: String(course)
        });

        return res.status(201).json({
            message: "Student created successfully",
            student: await redisClient.hGetAll(key)
        });
    } catch (error) {
        console.error("Create student error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// GET ALL STUDENTS
router.get("/", async (req, res) => {
    try {
        const keys = await redisClient.keys(`${STUDENT_KEY_PREFIX}*`);
        const students = await Promise.all(
            keys.map((key) => redisClient.hGetAll(key))
        );

        return res.status(200).json(students);
    } catch (error) {
        console.error("Get students error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// GET STUDENT BY ID
router.get("/:id", async (req, res) => {
    try {
        const key = `${STUDENT_KEY_PREFIX}${req.params.id}`;
        const student = await redisClient.hGetAll(key);

        if (Object.keys(student).length === 0) {
            return res.status(404).json({ message: "Student not found" });
        }

        return res.status(200).json(student);
    } catch (error) {
        console.error("Get student error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// UPDATE STUDENT
router.put("/:id", async (req, res) => {
    try {
        const key = `${STUDENT_KEY_PREFIX}${req.params.id}`;
        const existingStudent = await redisClient.hGetAll(key);

        if (Object.keys(existingStudent).length === 0) {
            return res.status(404).json({ message: "Student not found" });
        }

        const { name, email, course } = req.body;

        if (!name || !email || !course) {
            return res.status(400).json({
                message: "name, email and course are required"
            });
        }

        await redisClient.hSet(key, {
            name: String(name),
            email: String(email),
            course: String(course)
        });

        return res.status(200).json({
            message: "Student updated successfully",
            student: await redisClient.hGetAll(key)
        });
    } catch (error) {
        console.error("Update student error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// DELETE STUDENT
router.delete("/:id", async (req, res) => {
    try {
        const key = `${STUDENT_KEY_PREFIX}${req.params.id}`;
        const deleted = await redisClient.del(key);

        if (deleted === 0) {
            return res.status(404).json({ message: "Student not found" });
        }

        return res.status(200).json({
            message: "Student deleted successfully"
        });
    } catch (error) {
        console.error("Delete student error:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
