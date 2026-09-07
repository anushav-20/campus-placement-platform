import { Router } from "express";
import { pool } from "../db/pool";
import { authenticate, requireRole, AuthedRequest } from "../middleware/auth";
import { canTransition, checkEligibility, ApplicationStatus } from "../services/eligibilityEngine";

const router = Router();

// A student applies to a job -- rejected up front if they aren't eligible,
// preventing invalid applications from ever entering the pipeline
router.post("/", authenticate, requireRole("student"), async (req: AuthedRequest, res) => {
  const { student_id, job_id } = req.body;

  const [studentResult, jobResult] = await Promise.all([
    pool.query("SELECT * FROM students WHERE id = $1", [student_id]),
    pool.query("SELECT * FROM job_requirements WHERE id = $1", [job_id]),
  ]);
  const student = studentResult.rows[0];
  const job = jobResult.rows[0];
  if (!student || !job) return res.status(404).json({ error: "Student or job not found" });

  const eligibility = checkEligibility(student, job);
  if (!eligibility.eligible) {
    return res.status(400).json({ error: "Not eligible for this drive", reasons: eligibility.reasons });
  }

  try {
    const result = await pool.query(
      "INSERT INTO applications (student_id, job_id) VALUES ($1, $2) RETURNING *",
      [student_id, job_id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "Already applied to this drive" });
    }
    res.status(500).json({ error: err.message });
  }
});

// Advance (or reject) an application's status -- enforced through the state
// machine so the pipeline can't skip stages or move backward by mistake
router.patch("/:id/status", authenticate, requireRole("admin"), async (req, res) => {
  const { status: nextStatus } = req.body as { status: ApplicationStatus };

  const current = await pool.query("SELECT * FROM applications WHERE id = $1", [req.params.id]);
  const application = current.rows[0];
  if (!application) return res.status(404).json({ error: "Application not found" });

  if (!canTransition(application.status, nextStatus)) {
    return res.status(400).json({
      error: `Cannot move application from "${application.status}" directly to "${nextStatus}"`,
    });
  }

  const updated = await pool.query(
    "UPDATE applications SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *",
    [nextStatus, req.params.id]
  );
  res.json(updated.rows[0]);
});

router.get("/student/:studentId", async (req, res) => {
  const result = await pool.query(
    `SELECT a.*, j.title, c.name AS company_name FROM applications a
     JOIN job_requirements j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     WHERE a.student_id = $1 ORDER BY a.applied_at DESC`,
    [req.params.studentId]
  );
  res.json(result.rows);
});

export default router;
