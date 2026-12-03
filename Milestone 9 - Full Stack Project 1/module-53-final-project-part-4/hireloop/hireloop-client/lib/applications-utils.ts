import type { ApplicationStatus, JobApplication } from "@/types/application"

export const APPLICATION_STATUS_OPTIONS: ApplicationStatus[] = [
  "Applied",
  "Under Review",
  "Shortlisted",
  "Offered",
  "Rejected",
]

export interface ApplicationStatusStyle {
  label: string
  pillClass: string
  dotClass: string
}

const DEFAULT_STATUS_STYLE: ApplicationStatusStyle = {
  label: "Applied",
  pillClass: "border-indigo-500/30 bg-indigo-500/10 text-indigo-300",
  dotClass: "bg-indigo-400",
}

/**
 * Maps an application status string to consistent badge styles.
 */
export function getApplicationStatusStyle(
  status?: string
): ApplicationStatusStyle {
  const normalized = (status || "").toLowerCase()

  if (normalized.includes("shortlist")) {
    return {
      label: "Shortlisted",
      pillClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
      dotClass: "bg-emerald-400",
    }
  }

  if (normalized.includes("offer") || normalized.includes("accept")) {
    return {
      label: "Offered",
      pillClass: "border-purple-500/30 bg-purple-500/10 text-purple-300",
      dotClass: "bg-purple-400",
    }
  }

  if (normalized.includes("review")) {
    return {
      label: "Under Review",
      pillClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
      dotClass: "bg-amber-400",
    }
  }

  if (normalized.includes("reject")) {
    return {
      label: "Rejected",
      pillClass: "border-rose-500/30 bg-rose-500/10 text-rose-400",
      dotClass: "bg-rose-400",
    }
  }

  return DEFAULT_STATUS_STYLE
}

/**
 * Formats an ISO date string into a readable short date (e.g. "Dec 3, 2026").
 */
export function formatDisplayDate(dateStr?: string): string {
  if (!dateStr) return "Recently"
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return String(dateStr)
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

/**
 * Extracts the uppercase initial letter for an applicant avatar.
 */
export function getApplicantInitial(name?: string): string {
  return (name || "A").charAt(0).toUpperCase()
}

/**
 * Checks whether an application status matches the selected status filter.
 */
export function matchesStatusFilter(
  appStatus: string,
  filter: string
): boolean {
  if (filter === "All") return true
  const current = appStatus.toLowerCase()
  const target = filter.toLowerCase()
  if (target === "under review") return current.includes("review")
  return current.includes(target)
}

export interface ApplicationStats {
  total: number
  underReview: number
  shortlisted: number
  offered: number
}

/**
 * Computes recruiter pipeline counts in a single pass.
 */
export function computeApplicationStats(
  applications: JobApplication[]
): ApplicationStats {
  let underReview = 0
  let shortlisted = 0
  let offered = 0

  for (const app of applications) {
    const s = (app.status || "").toLowerCase()
    if (s.includes("review")) underReview++
    if (s.includes("shortlist")) shortlisted++
    if (s.includes("offer") || s.includes("accept")) offered++
  }

  return {
    total: applications.length,
    underReview,
    shortlisted,
    offered,
  }
}
