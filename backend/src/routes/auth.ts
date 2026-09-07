import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { pool } from "../db/pool";

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["student", "admin"]),
  full_name: z.string().min(1).optional(),
  branch: z.string().optional(),
  cgpa: z.number().min(0).max(10).optional(),
  backlogs: z.number().int().min(0).optional(),
  graduation_year: z.number().int().optional(),
});

router.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const data = parsed.data;

  const passwordHash = await bcrypt.hash(data.password, 10);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const userResult = await client.query(
      "INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id, email, role",
      [data.email, passwordHash, data.role]
    );
    const user = userResult.rows[0];

    if (data.role === "student") {
      if (!data.full_name || !data.branch || data.cgpa === undefined || !data.graduation_year) {
        throw new Error("Student registration requires full_name, branch, cgpa, and graduation_year");
      }
      await client.query(
        `INSERT INTO students (user_id, full_name, branch, cgpa, backlogs, graduation_year)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [user.id, data.full_name, data.branch, data.cgpa, data.backlogs ?? 0, data.graduation_year]
      );
    }

    await client.query("COMMIT");
    res.status(201).json({ user });
  } catch (err: any) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET as string, { expiresIn: "12h" });
  res.json({ token, role: user.role });
});

export default router;
