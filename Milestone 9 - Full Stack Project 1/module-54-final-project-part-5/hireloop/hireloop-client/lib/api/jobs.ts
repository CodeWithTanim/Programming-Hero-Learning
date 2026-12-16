import { authClient } from "@/lib/auth-client"
import type { JobListing } from "@/types/job"

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"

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

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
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
 * Fetch all jobs, optionally filtered by the recruiter's email and query parameters
 * Example: getJobs(undefined, "jobType=part-time&isRemote=true")
 */
export async function getJobs(
  email?: string,
  query: string = ""
): Promise<JobListing[]> {
  const cleanQuery = query.startsWith("?") ? query.slice(1) : query
  const searchParams = new URLSearchParams(cleanQuery)

  if (email) {
    searchParams.set("email", email)
  }

  const queryString = searchParams.toString()
  const url = queryString
    ? `${API_BASE_URL}/jobs?${queryString}`
    : `${API_BASE_URL}/jobs`

  const data = await handleResponse<JobListing[]>(
    await fetch(url, { method: "GET", cache: "no-store" })
  )

  if (!Array.isArray(data)) return []

  // If email was provided, strictly ensure jobs belong to that recruiter
  const filtered = email ? data.filter((item) => item.postedBy === email) : data

  return filtered.map((item) => ({
    ...item,
    id: item._id || item.id,
    applicantsCount: item.applicantsCount || 0,
    status: item.status || "Active",
  }))
}

/**
 * Fetch a single job by ID
 */
export async function getJobById(id: string): Promise<JobListing> {
  const data = await handleResponse<JobListing>(
    await fetch(`${API_BASE_URL}/jobs/${id}`, {
      method: "GET",
      cache: "no-store",
    })
  )
  return {
    ...data,
    id: data._id || data.id,
  }
}

/**
 * Create a new job listing (Server Action powered by protectedMutation)
 */
export { createJob } from "@/lib/actions/jobs"

/**
 * Update an existing job by ID
 */
export async function updateJob(
  id: string,
  payload: Partial<JobListing>
): Promise<{ acknowledged: boolean; modifiedCount: number }> {
  const authHeaders = await getClientAuthHeaders()
  return handleResponse<{ acknowledged: boolean; modifiedCount: number }>(
    await fetch(`${API_BASE_URL}/jobs/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify(payload),
    })
  )
}

/**
 * Permanently delete a job by ID
 */
export async function deleteJob(
  id: string
): Promise<{ acknowledged: boolean; deletedCount: number }> {
  const authHeaders = await getClientAuthHeaders()
  return handleResponse<{ acknowledged: boolean; deletedCount: number }>(
    await fetch(`${API_BASE_URL}/jobs/${id}`, {
      method: "DELETE",
      headers: authHeaders,
    })
  )
}

/**
 * Fetch a list of jobs by their IDs
 */
export async function getJobsByIds(ids: string[]): Promise<JobListing[]> {
  const cleanIds = ids.filter(Boolean)
  if (cleanIds.length === 0) return []
  return getJobs(undefined, `ids=${cleanIds.join(",")}`)
}
