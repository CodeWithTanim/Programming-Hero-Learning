"use server"

import { protectedMutation } from "@/lib/core/server"
import type { CreateApplicationPayload } from "@/types/application"

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:5000"

export const createApplication = async (
  data: CreateApplicationPayload | Record<string, unknown>
) => {
  const api = `${BASE_URL}/applications`
  const res = await protectedMutation(api, "POST", data)
  const payload = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(
      (payload as { error?: string; message?: string }).error ||
        (payload as { message?: string }).message ||
        `Request failed with status ${res.status}`
    )
  }
  return payload
}
