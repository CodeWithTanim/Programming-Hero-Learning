import { authClient } from "@/lib/auth-client"
import { API_BASE_URL, ApiError } from "./jobs"
import type {
  CreateApplicationPayload,
  JobApplication,
} from "@/types/application"

async function getClientAuthHeaders(): Promise<Record<string, string>> {
  if (typeof window === "undefined") return {}
  try {
    const session = await authClient.getSession()
    const token = session?.data?.session?.token
    if (token) {
      return { Authorization: `Bearer ${token}` }
    }
  } catch {
    // ignore
  }
  return {}
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new ApiError(
      errorData.error || `Request failed with status ${res.status}`,
      res.status
    )
  }
  return res.json()
}

/**
 * Submit a job application for the current user
 */
export async function applyForJob(
  payload: CreateApplicationPayload
): Promise<{ success: boolean; insertedId?: string; message?: string }> {
  const authHeaders = await getClientAuthHeaders()
  const res = await fetch(`${API_BASE_URL}/applications`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders },
    body: JSON.stringify(payload),
  })
  return handleResponse(res)
}

/**
 * Fetch all applications across the platform (for admins)
 */
export async function getAllApplications(): Promise<JobApplication[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/applications`, {
      method: "GET",
      cache: "no-store",
    })
    const data = await handleResponse<JobApplication[]>(res)
    if (!Array.isArray(data)) return []
    return data.map((item) => ({
      ...item,
      id: item._id || item.id,
    }))
  } catch (err) {
    console.error("Failed to fetch all applications:", err)
    return []
  }
}

/**
 * Fetch all applications submitted by a user (by applicant email)
 */
export async function getUserApplications(
  email: string
): Promise<JobApplication[]> {
  if (!email) return []
  const headers = await getClientAuthHeaders()
  const res = await fetch(
    `${API_BASE_URL}/applications?email=${encodeURIComponent(email)}`,
    {
      method: "GET",
      headers,
      cache: "no-store",
    }
  )
  const data = await handleResponse<JobApplication[]>(res)
  if (!Array.isArray(data)) return []
  return data.map((item) => ({
    ...item,
    id: item._id || item.id,
  }))
}

/**
 * Check if a user has already applied for a specific job
 */
export async function checkHasApplied(
  jobId: string,
  email: string
): Promise<boolean> {
  if (!jobId || !email) return false
  try {
    const res = await fetch(
      `${API_BASE_URL}/applications/check?jobId=${encodeURIComponent(jobId)}&email=${encodeURIComponent(email)}`,
      {
        method: "GET",
        cache: "no-store",
      }
    )
    const data = await handleResponse<{ hasApplied: boolean }>(res)
    return Boolean(data.hasApplied)
  } catch {
    return false
  }
}

/**
 * Get total application count for a query / user
 * Endpoint: /application/count?${query}
 * Example: getApplicationCount(`email=${encodeURIComponent(userEmail)}`)
 */
export async function getApplicationCount(
  query: string = ""
): Promise<number> {
  const cleanQuery = query.startsWith("?") ? query.slice(1) : query
  const url = cleanQuery
    ? `${API_BASE_URL}/application/count?${cleanQuery}`
    : `${API_BASE_URL}/application/count`

  const res = await fetch(url, {
    method: "GET",
    cache: "no-store",
  })
  const data = await handleResponse<{ count: number } | number>(res)
  if (typeof data === "number") {
    return data
  }
  return typeof data?.count === "number"
    ? data.count
    : Number(data?.count || 0)
}

export { createApplication } from "@/lib/actions/applications"

/**
 * Fetch all applications for a single job ID (per-job view for recruiters)
 */
export async function getApplicationsByJobId(
  jobId: string
): Promise<JobApplication[]> {
  if (!jobId) return []
  const headers = await getClientAuthHeaders()
  const res = await fetch(
    `${API_BASE_URL}/applications?jobId=${encodeURIComponent(jobId)}`,
    {
      method: "GET",
      headers,
      cache: "no-store",
    }
  )
  const data = await handleResponse<JobApplication[]>(res)
  if (!Array.isArray(data)) return []
  return data
    .filter((item) => String(item.jobId) === String(jobId))
    .map((item) => ({
      ...item,
      id: item._id || item.id,
    }))
}

/**
 * Fetch all applications matching a list of job IDs (for recruiters)
 */
export async function getApplicationsByJobIds(
  jobIds: string[]
): Promise<JobApplication[]> {
  if (!jobIds || jobIds.length === 0) return []
  const headers = await getClientAuthHeaders()
  const res = await fetch(
    `${API_BASE_URL}/applications?jobIds=${encodeURIComponent(jobIds.join(","))}`,
    {
      method: "GET",
      headers,
      cache: "no-store",
    }
  )
  const data = await handleResponse<JobApplication[]>(res)
  if (!Array.isArray(data)) return []
  return data.map((item) => ({
    ...item,
    id: item._id || item.id,
  }))
}

/**
 * Update candidate application status
 */
export async function updateApplicationStatus(
  applicationId: string,
  status: string,
  notes?: string
): Promise<{ success: boolean }> {
  const authHeaders = await getClientAuthHeaders()
  const res = await fetch(`${API_BASE_URL}/applications/${applicationId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders },
    body: JSON.stringify({ status, notes }),
  })
  return handleResponse(res)
}

/**
 * Delete application record
 */
export async function deleteApplication(
  applicationId: string
): Promise<{ success: boolean }> {
  const authHeaders = await getClientAuthHeaders()
  const res = await fetch(`${API_BASE_URL}/applications/${applicationId}`, {
    method: "DELETE",
    headers: authHeaders,
  })
  return handleResponse(res)
}
