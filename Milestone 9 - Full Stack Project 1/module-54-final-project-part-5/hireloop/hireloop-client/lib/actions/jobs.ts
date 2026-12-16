"use server"

import { protectedMutation } from "@/lib/core/server"
import type { JobFormData, JobListing } from "@/types/job"

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"

/**
 * Server Action to create a new job listing using protectedMutation.
 */
export async function createJob(
  payload: JobFormData & {
    postedBy?: string
    postedByName?: string
    recruiterId?: string
    createdAt?: string
  }
): Promise<JobListing> {
  const formattedPayload = {
    ...payload,
    title: payload.title.trim(),
    company: payload.company.trim(),
    location: payload.isRemote
      ? "Remote / Worldwide"
      : payload.location.trim() || "Remote",
    minSalary: payload.minSalary ? Number(payload.minSalary) : 0,
    maxSalary: payload.maxSalary ? Number(payload.maxSalary) : 0,
    responsibilities: payload.responsibilities.trim(),
    requirements: payload.requirements.trim(),
    benefits: payload.benefits.trim(),
    status: payload.status || "Active",
    createdAt: payload.createdAt || new Date().toISOString(),
  }

  const api = `${API_BASE_URL}/jobs`
  const res = await protectedMutation(api, "POST", formattedPayload)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(
      (data as { error?: string; message?: string }).error ||
        (data as { message?: string }).message ||
        `Request failed with status ${res.status}`
    )
  }
  return data as JobListing
}
