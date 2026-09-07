import React, { useEffect, useState } from "react";
import { Routes, Route, Link } from "react-router-dom";
import { api, JobRequirement, Application } from "./api";

function StudentDashboard() {
  const [studentId, setStudentId] = useState("1");
  const [eligibleJobs, setEligibleJobs] = useState<JobRequirement[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);

  const load = async () => {
    const [jobsRes, appsRes] = await Promise.all([
      api.get(`/jobs/eligible/${studentId}`),
      api.get(`/applications/student/${studentId}`),
    ]);
    setEligibleJobs(jobsRes.data);
    setApplications(appsRes.data);
  };

  useEffect(() => { load(); }, [studentId]);

  const apply = async (jobId: number) => {
    await api.post("/applications", { student_id: Number(studentId), job_id: jobId });
    load();
  };

  return (
    <div className="container">
      <h1>Student Dashboard</h1>
      <label>
        Student ID:
        <input value={studentId} onChange={(e) => setStudentId(e.target.value)} />
      </label>

      <h2>Drives You're Eligible For</h2>
      <div className="job-list">
        {eligibleJobs.map((job) => (
          <div key={job.id} className="job-card">
            <strong>{job.title}</strong> at {job.company_name}
            <p>CTC: {job.ctc_lpa ?? "N/A"} LPA</p>
            <button onClick={() => apply(job.id)}>Apply</button>
          </div>
        ))}
        {eligibleJobs.length === 0 && <p className="empty">No eligible drives found right now.</p>}
      </div>

      <h2>Your Applications</h2>
      <table>
        <thead><tr><th>Company</th><th>Role</th><th>Status</th></tr></thead>
        <tbody>
          {applications.map((a) => (
            <tr key={a.id}>
              <td>{a.company_name}</td>
              <td>{a.title}</td>
              <td><span className={`status status-${a.status}`}>{a.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AdminEligibilityReport() {
  const [jobId, setJobId] = useState("1");
  const [report, setReport] = useState<any>(null);

  const runReport = async () => {
    const res = await api.get(`/jobs/${jobId}/eligibility-report`);
    setReport(res.data);
  };

  return (
    <div className="container">
      <h1>Placement Cell: Eligibility Report</h1>
      <label>
        Job ID:
        <input value={jobId} onChange={(e) => setJobId(e.target.value)} />
      </label>
      <button onClick={runReport}>Run Report</button>

      {report && (
        <div className="report">
          <h2>{report.job_title}</h2>
          <p>{report.eligible_count} of {report.total_students} students eligible</p>
          <table>
            <thead><tr><th>Student</th><th>Eligible</th><th>Reasons</th></tr></thead>
            <tbody>
              {report.report.map((r: any) => (
                <tr key={r.student_id}>
                  <td>{r.full_name}</td>
                  <td>{r.eligible ? "Yes" : "No"}</td>
                  <td>{r.reasons.join("; ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <>
      <nav className="navbar">
        <Link to="/">Student View</Link>
        <Link to="/admin">Admin View</Link>
      </nav>
      <Routes>
        <Route path="/" element={<StudentDashboard />} />
        <Route path="/admin" element={<AdminEligibilityReport />} />
      </Routes>
    </>
  );
}
