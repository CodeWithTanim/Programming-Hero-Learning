import { authClient } from "@/lib/auth-client"
import { API_BASE_URL } from "./jobs"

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

export interface UserRecord {
  _id?: string
  id?: string
  name?: string
  email: string
  role?: string
  image?: string | null
  status?: string
  premium?: boolean
  isPremium?: boolean
  plan?: string
  headline?: string
  bio?: string
  company?: string
  companyWebsite?: string
  industry?: string
  companySize?: string
  location?: string
  companyBio?: string
  companyLogo?: string
  createdAt?: string | Date
  updatedAt?: string | Date
}

export const getUsers = async (): Promise<UserRecord[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/users`, {
      cache: "no-store",
    })
    if (!response.ok) return []
    const data = await response.json()
    return Array.isArray(data) ? data : []
  } catch (error) {
    console.error("Failed to fetch users:", error)
    return []
  }
}

export const getUserPremiumById = async (userId: string) => {
  const response = await fetch(`${API_BASE_URL}/users/${userId}/premium`, {
    cache: "no-store",
  })
  return response.json()
}

export { updateUserRole } from "@/lib/actions/users"

export const getUserById = async (userId: string) => {
  const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
    cache: "no-store",
  })
  return response.json()
}

export const updateUserById = async (
  userId: string,
  data: Record<string, unknown>
) => {
  const authHeaders = await getClientAuthHeaders()
  const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders,
    },
    body: JSON.stringify(data),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.message || result.error || "Failed to update user")
  }
  return result
}

export const deleteUserById = async (userId: string) => {
  const authHeaders = await getClientAuthHeaders()
  const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
    method: "DELETE",
    headers: authHeaders,
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.message || result.error || "Failed to delete user")
  }
  return result
}
