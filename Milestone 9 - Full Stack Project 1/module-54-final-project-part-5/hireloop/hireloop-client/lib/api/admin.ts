import { redirect } from "next/navigation"
import { authFetch } from "@/lib/core/server"
import { API_BASE_URL } from "./jobs"
import type { PaymentRecord } from "./payments"
import type { UserRecord } from "./users"
import type { JobApplication } from "@/types/application"
import type { JobListing } from "@/types/job"

async function parseAdminResponse<T>(res: Response): Promise<T[]> {
  if (res.status === 401 || res.status === 403) {
    redirect("/unauthorized")
  }
  if (!res.ok) {
    return []
  }
  const data = await res.json().catch(() => [])
  return Array.isArray(data) ? data : []
}

export async function getAdminUsers(): Promise<UserRecord[]> {
  try {
    const res = await authFetch(`${API_BASE_URL}/users`)
    return parseAdminResponse<UserRecord>(res)
  } catch (err) {
    if ((err as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) {
      throw err
    }
    console.error("Failed to fetch admin users:", err)
    return []
  }
}

export async function getAdminJobs(): Promise<JobListing[]> {
  try {
    const res = await authFetch(`${API_BASE_URL}/jobs`)
    const data = await parseAdminResponse<JobListing>(res)
    return data.map((item) => ({
      ...item,
      id: item._id || item.id,
      applicantsCount: item.applicantsCount || 0,
      status: item.status || "Active",
    }))
  } catch (err) {
    if ((err as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) {
      throw err
    }
    console.error("Failed to fetch admin jobs:", err)
    return []
  }
}

export async function getAdminPayments(): Promise<PaymentRecord[]> {
  try {
    const res = await authFetch(`${API_BASE_URL}/payments`)
    return parseAdminResponse<PaymentRecord>(res)
  } catch (err) {
    if ((err as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) {
      throw err
    }
    console.error("Failed to fetch admin payments:", err)
    return []
  }
}

export async function getAdminApplications(): Promise<JobApplication[]> {
  try {
    const res = await authFetch(`${API_BASE_URL}/applications`)
    const data = await parseAdminResponse<JobApplication>(res)
    return data.map((item) => ({
      ...item,
      id: item._id || item.id,
    }))
  } catch (err) {
    if ((err as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) {
      throw err
    }
    console.error("Failed to fetch admin applications:", err)
    return []
  }
}
