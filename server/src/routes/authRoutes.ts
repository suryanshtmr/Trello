import { Router } from "express";
import { User } from "../models/User.js";
import jwt from "jsonwebtoken";
export const authRouter = Router();

authRouter.post("/signup", async (req, res) => {
  try { 
    const { username, email, password } = req.body;
    if (typeof username !== "string" || !username.trim() || typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
      return res
        .status(400)
        .json({ message: "Please provide username,email and password" });
    }
    const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "User with this email already exist" });
    }
    const newUser = await User.create({ username: username.trim(), email: email.trim().toLowerCase(), password });
    res.status(201).json({
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      return res.status(400).json({ message: "Username or email already exists" });
    }
    res.status(500).json({ message: "Error creating user" });
  }
});

authRouter.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
      return res
        .status(400)
        .json({ message: "Please provide email and password" });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }
    const token = jwt.sign(
      { userId: String(user._id) },
      process.env.JWT_SECRET as string,
      { expiresIn: "1h" }
    );
    res.json({ token,
        user: {
            id: user.id,
            username: user.username,
            email: user.email,
        }
    });
  } catch (error) {
    res.status(500).json({ message: "Error logging in" });
  }
});
