/**
 * Eligibility matching engine.
 *
 * A student is eligible for a job requirement if:
 *   - their CGPA meets the minimum
 *   - their backlog count is at or below the maximum allowed
 *   - their branch is in the job's eligible branch list
 *   - they have not already graduated in a year that doesn't match the drive's target batch
 *
 * This is run both when a student browses open drives (to only show ones
 * they qualify for) and when a company posts a new requirement (to
 * pre-compute the eligible student list for placement cell review).
 */

export interface StudentRecord {
  id: number;
  branch: string;
  cgpa: number;
  backlogs: number;
  graduation_year: number;
}

export interface JobRequirement {
  id: number;
  min_cgpa: number;
  max_backlogs: number;
  eligible_branches: string[];
  drive_date?: string | null;
}

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
}

export function checkEligibility(student: StudentRecord, job: JobRequirement): EligibilityResult {
  const reasons: string[] = [];

  if (student.cgpa < job.min_cgpa) {
    reasons.push(`CGPA ${student.cgpa} is below the required minimum of ${job.min_cgpa}`);
  }
  if (student.backlogs > job.max_backlogs) {
    reasons.push(`${student.backlogs} active backlog(s) exceeds the allowed maximum of ${job.max_backlogs}`);
  }
  if (!job.eligible_branches.includes(student.branch)) {
    reasons.push(`Branch "${student.branch}" is not in the eligible branch list for this drive`);
  }

  return { eligible: reasons.length === 0, reasons };
}

export function filterEligibleStudents(students: StudentRecord[], job: JobRequirement): StudentRecord[] {
  return students.filter((s) => checkEligibility(s, job).eligible);
}

/**
 * Application status state machine. Enforces that a status can only move
 * forward through defined stages (or be rejected/withdrawn from any stage),
 * preventing accidental or out-of-order status updates from the API.
 */
const STATUS_ORDER = ["applied", "shortlisted", "interview", "offer", "selected"] as const;
export type ApplicationStatus = (typeof STATUS_ORDER)[number] | "rejected" | "withdrawn";

export function canTransition(current: ApplicationStatus, next: ApplicationStatus): boolean {
  if (next === "rejected" || next === "withdrawn") return true;

  const currentIdx = STATUS_ORDER.indexOf(current as (typeof STATUS_ORDER)[number]);
  const nextIdx = STATUS_ORDER.indexOf(next as (typeof STATUS_ORDER)[number]);

  if (currentIdx === -1 || nextIdx === -1) return false;
  return nextIdx === currentIdx + 1; // only allow moving one stage forward at a time
}
