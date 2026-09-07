import { Router } from "express";
import { pool } from "../db/pool";
import { authenticate, requireRole, AuthedRequest } from "../middleware/auth";
import { filterEligibleStudents, checkEligibility } from "../services/eligibilityEngine";

const router = Router();

// Admin creates a new job requirement (a company's drive posting)
router.post("/", authenticate, requireRole("admin"), async (req: AuthedRequest, res) => {
  const { company_id, title, min_cgpa, max_backlogs, eligible_branches, ctc_lpa, drive_date } = req.body;

  const result = await pool.query(
    `INSERT INTO job_requirements (company_id, title, min_cgpa, max_backlogs, eligible_branches, ctc_lpa, drive_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [company_id, title, min_cgpa, max_backlogs, eligible_branches, ctc_lpa, drive_date]
  );
  res.status(201).json(result.rows[0]);
});

router.get("/", async (req, res) => {
  const result = await pool.query(
    `SELECT j.*, c.name AS company_name FROM job_requirements j
     JOIN companies c ON c.id = j.company_id ORDER BY j.drive_date ASC NULLS LAST`
  );
  res.json(result.rows);
});

// Returns only the drives a given student is eligible for -- the core
// "reduce manual coordination" feature: students don't have to manually
// check every posting against their own profile
router.get("/eligible/:studentId", async (req, res) => {
  const studentResult = await pool.query("SELECT * FROM students WHERE id = $1", [req.params.studentId]);
  const student = studentResult.rows[0];
  if (!student) return res.status(404).json({ error: "Student not found" });

  const jobsResult = await pool.query(
    `SELECT j.*, c.name AS company_name FROM job_requirements j JOIN companies c ON c.id = j.company_id`
  );

  const eligibleJobs = jobsResult.rows.filter((job) => checkEligibility(student, job).eligible);
  res.json(eligibleJobs);
});

// Admin-facing: for a given job, returns the full eligible student list plus
// the reasons any ineligible student was excluded, for placement cell review
router.get("/:jobId/eligibility-report", authenticate, requireRole("admin"), async (req, res) => {
  const jobResult = await pool.query("SELECT * FROM job_requirements WHERE id = $1", [req.params.jobId]);
  const job = jobResult.rows[0];
  if (!job) return res.status(404).json({ error: "Job requirement not found" });

  const studentsResult = await pool.query("SELECT * FROM students");
  const report = studentsResult.rows.map((student) => ({
    student_id: student.id,
    full_name: student.full_name,
    ...checkEligibility(student, job),
  }));

  res.json({
    job_title: job.title,
    total_students: report.length,
    eligible_count: report.filter((r) => r.eligible).length,
    report,
  });
});

export default router;
