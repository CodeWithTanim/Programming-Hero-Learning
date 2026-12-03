"use client"

import * as React from "react"

/**
 * Reusable status pill for Active / Suspended user accounts.
 */
export function UserStatusBadge({ status }: { status?: string }) {
  const isSuspended = (status || "Active").toLowerCase() === "suspended"

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
        isSuspended
          ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${
          isSuspended ? "bg-rose-400" : "bg-emerald-400"
        }`}
      />
      <span>{isSuspended ? "Suspended" : "Active"}</span>
    </span>
  )
}
