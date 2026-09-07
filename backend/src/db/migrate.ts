import { pool } from "./pool";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('student', 'admin')),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS students (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  full_name VARCHAR(150) NOT NULL,
  branch VARCHAR(80) NOT NULL,
  cgpa NUMERIC(3,2) NOT NULL CHECK (cgpa >= 0 AND cgpa <= 10),
  backlogs INTEGER DEFAULT 0,
  graduation_year INTEGER NOT NULL,
  resume_url TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS companies (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  website TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_requirements (
  id SERIAL PRIMARY KEY,
  company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  min_cgpa NUMERIC(3,2) NOT NULL DEFAULT 0,
  max_backlogs INTEGER NOT NULL DEFAULT 0,
  eligible_branches TEXT[] NOT NULL,
  ctc_lpa NUMERIC(6,2),
  drive_date DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS applications (
  id SERIAL PRIMARY KEY,
  student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
  job_id INTEGER REFERENCES job_requirements(id) ON DELETE CASCADE,
  status VARCHAR(30) NOT NULL DEFAULT 'applied',
  applied_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE (student_id, job_id)
);

CREATE TABLE IF NOT EXISTS selection_rounds (
  id SERIAL PRIMARY KEY,
  application_id INTEGER REFERENCES applications(id) ON DELETE CASCADE,
  round_name VARCHAR(80) NOT NULL,
  round_order INTEGER NOT NULL,
  result VARCHAR(20) DEFAULT 'pending',
  scheduled_at TIMESTAMP,
  notes TEXT
);
`;

async function migrate() {
  await pool.query(SCHEMA);
  console.log("Migration complete.");
  await pool.end();
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
