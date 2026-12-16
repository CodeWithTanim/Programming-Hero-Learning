"use client"

import * as React from "react"
import { Briefcase, ShieldCheck, User } from "lucide-react"

interface RoleBadgeConfig {
  label: string
  pillClass: string
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
}

const ROLE_CONFIG_MAP: Record<string, RoleBadgeConfig> = {
  recruiter: {
    label: "Recruiter",
    pillClass: "border-[#5c53fe]/40 bg-[#5c53fe]/15 text-[#9a94ff]",
    icon: Briefcase,
  },
  admin: {
    label: "Admin",
    pillClass: "border-amber-500/35 bg-amber-500/15 text-amber-300",
    icon: ShieldCheck,
  },
  seeker: {
    label: "Seeker",
    pillClass: "border-white/15 bg-white/[0.06] text-neutral-300",
    icon: User,
  },
}

/**
 * Reusable pill badge displaying a user's platform role.
 */
export function UserRoleBadge({ role }: { role?: string }) {
  const normalized = (role || "seeker").toLowerCase()
  const key = normalized === "recuiter" ? "recruiter" : normalized
  const config = ROLE_CONFIG_MAP[key] || ROLE_CONFIG_MAP.seeker
  const Icon = config.icon

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${config.pillClass}`}
    >
      <Icon className="size-3 shrink-0" />
      <span>{config.label}</span>
    </span>
  )
}
