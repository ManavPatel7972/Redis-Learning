import express from "express";
import bcrypt from "bcryptjs";

const router = express.Router();

// DEMO ONLY: users are kept in memory and disappear when Node.js restarts.
// Replace this array with MongoDB, MySQL, PostgreSQL, etc. for a real app.
const users = [
  {
    id: 1,
    name: "Manav",
    email: "manav@gmail.com",
    password: bcrypt.hashSync("123456", 10)
  }
];

// Register a demo user
router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: "Name, email and password are required."
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = users.find((user) => user.email === normalizedEmail);

    if (existingUser) {
      return res.status(409).json({ message: "Email is already registered." });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    users.push({
      id: Date.now(),
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword
    });

    return res.status(201).json({ message: "Registration successful." });
  } catch (error) {
    return next(error);
  }
});

// Login and create a server-side session
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = users.find((item) => item.email === normalizedEmail);

    // Use the same message for unknown email and incorrect password.
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    // Regenerate the session ID after authentication to reduce session-fixation risk.
    req.session.regenerate((error) => {
      if (error) return next(error);

      req.session.user = {
        id: user.id,
        name: user.name,
        email: user.email
      };

      req.session.save((saveError) => {
        if (saveError) return next(saveError);

        return res.json({
          message: "Login successful.",
          user: req.session.user
        });
      });
    });
  } catch (error) {
    return next(error);
  }
});

// Return the currently authenticated user
router.get("/me", (req, res) => {
  if (!req.session?.user) {
    return res.status(401).json({ message: "Not logged in." });
  }

  return res.json({ user: req.session.user });
});

// Destroy the Redis-backed session and clear the browser cookie
router.post("/logout", (req, res, next) => {
  if (!req.session) {
    res.clearCookie("connect.sid");
    return res.json({ message: "Logged out." });
  }

  req.session.destroy((error) => {
    if (error) return next(error);

    res.clearCookie("connect.sid", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production"
    });

    return res.json({ message: "Logout successful." });
  });
});

export default router;
