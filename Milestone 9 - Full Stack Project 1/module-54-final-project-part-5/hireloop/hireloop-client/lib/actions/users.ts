"use server"

import { protectedMutation } from "@/lib/core/server"

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"

/**
 * Server Action for Admins to update a user's platform role via protectedMutation.
 */
export async function updateUserRole(
  userId: string,
  role: "seeker" | "recruiter" | "admin"
) {
  const api = `${API_BASE_URL}/users/${userId}/role`
  const response = await protectedMutation(api, "PATCH", { role })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(
      (result as { message?: string; error?: string }).message ||
        (result as { error?: string }).error ||
        `Request failed with status ${response.status}`
    )
  }
  return result
}
