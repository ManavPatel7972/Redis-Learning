import express from "express";
import redisClient from "../config/redis.js";

import {
  getStudentFromDatabase,
  updateStudentInDatabase,
  deleteStudentFromDatabase,
} from "../data.js";

import { cacheMiddleware } from "../middleware/cacheMiddleware.js";

const router = express.Router();

// GET ALL STUDENTS
router.get("/", async (req, res) => {
  res.json({
    message: "Student list API",
  });
});

// GET STUDENT BY ID WITH REDIS CACHING
router.get("/:id", cacheMiddleware(60), async (req, res) => {
  try {
    const { id } = req.params;

    // Fetch from original database
    const student = await getStudentFromDatabase(id);

    if (!student) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    res.status(200).json({
      source: "Database",
      data: student,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

// UPDATE STUDENT
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const updatedStudent = await updateStudentInDatabase(id, req.body);

    if (!updatedStudent) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    // Invalidate cache
    await redisClient.del(`cache:/students/${id}`);

    res.json({
      message: "Student updated successfully",
      data: updatedStudent,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

// DELETE STUDENT
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await deleteStudentFromDatabase(id);

    if (!deleted) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    // Invalidate cache
    await redisClient.del(`cache:/students/${id}`);

    res.json({
      message: "Student deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

export default router;
