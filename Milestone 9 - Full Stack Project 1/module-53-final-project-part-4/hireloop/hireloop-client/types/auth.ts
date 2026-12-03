export const USER_ROLES = ["seeker", "recruiter", "admin"] as const

export type UserRole = (typeof USER_ROLES)[number]

/**
 * Backward compatibility aliases
 */
export type Role = UserRole
export type DashboardRole = UserRole

export interface AuthSessionUser {
  id: string
  name: string
  email: string
  role?: UserRole
  image?: string | null
  emailVerified?: boolean
  premium?: boolean
  isPremium?: boolean
  plan?: string
  headline?: string
  bio?: string
  skills?: string[]
  resume?: string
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
