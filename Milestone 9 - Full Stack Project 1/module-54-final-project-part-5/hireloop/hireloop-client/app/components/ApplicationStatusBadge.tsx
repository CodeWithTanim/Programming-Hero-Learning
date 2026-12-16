"use client"

import * as React from "react"
import { getApplicationStatusStyle } from "@/lib/applications-utils"

interface ApplicationStatusBadgeProps {
  status?: string
}

/**
 * Color-coded pill badge for candidate application stages.
 */
export function ApplicationStatusBadge({ status }: ApplicationStatusBadgeProps) {
  const style = getApplicationStatusStyle(status)
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.pillClass}`}
    >
      <span className={`size-1.5 rounded-full ${style.dotClass}`} />
      <span>{style.label}</span>
    </span>
  )
}
