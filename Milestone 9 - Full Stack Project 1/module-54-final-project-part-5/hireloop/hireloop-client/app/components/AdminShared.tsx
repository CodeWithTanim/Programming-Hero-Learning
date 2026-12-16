"use client"

import * as React from "react"
import { Bell, ChevronDown, HelpCircle, Search } from "lucide-react"

interface AdminTopBarProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  rightLabel?: string
}

/**
 * Shared top navigation shell for Admin Console pages matching the Figma design.
 */
export function AdminTopBar({
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Global search...",
  rightLabel = "Admin View",
}: AdminTopBarProps) {
  return (
    <div className="flex items-center justify-between border-b border-white/5 px-6 py-3.5 md:px-8">
      <div className="relative w-full max-w-xs">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-9 w-full rounded-lg border border-white/10 bg-[#0d0d12] pr-3 pl-9 text-xs text-white placeholder-neutral-500 focus:border-white/25 focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-4 text-neutral-400">
        <button
          type="button"
          aria-label="Notifications"
          className="relative cursor-pointer transition-colors hover:text-white"
        >
          <Bell className="size-4" />
          <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full border border-[#010103] bg-red-500" />
        </button>
        <button
          type="button"
          aria-label="Help"
          className="cursor-pointer transition-colors hover:text-white"
        >
          <HelpCircle className="size-4" />
        </button>
        <div className="hidden items-center gap-1.5 border-l border-white/10 pl-4 text-xs font-medium text-neutral-300 sm:flex">
          <span>{rightLabel}</span>
          <ChevronDown className="size-3.5 text-neutral-500" />
        </div>
      </div>
    </div>
  )
}

interface AdminStatCardProps {
  title: string
  value: string | number
  badge?: string
  badgeTone?: "emerald" | "amber" | "rose" | "neutral"
  note?: string
}

const TONE_CLASSES: Record<NonNullable<AdminStatCardProps["badgeTone"]>, string> =
  {
    emerald: "text-emerald-400",
    amber: "text-amber-400",
    rose: "text-rose-400",
    neutral: "text-neutral-400",
  }

/**
 * Dark bento KPI card used across Admin Console views.
 */
export function AdminStatCard({
  title,
  value,
  badge,
  badgeTone = "emerald",
  note,
}: AdminStatCardProps) {
  return (
    <div className="rounded-xl border border-white/5 bg-[#0d0d12] p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-neutral-400">{title}</p>
        {badge && (
          <span className={`text-[11px] font-semibold ${TONE_CLASSES[badgeTone]}`}>
            {badge}
          </span>
        )}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
        {value}
      </p>
      {note && (
        <p className={`mt-1.5 text-xs font-medium ${TONE_CLASSES[badgeTone]}`}>
          {note}
        </p>
      )}
    </div>
  )
}

/**
 * Status pill for Stripe payment / subscription transactions.
 */
export function PaymentStatusBadge({
  status,
  paymentStatus,
}: {
  status?: string
  paymentStatus?: string
}) {
  const raw = (paymentStatus || status || "").toLowerCase()
  const isSuccess = raw === "paid" || raw === "complete" || raw === "success"
  const isFailed = raw === "failed" || raw === "expired" || raw === "canceled"

  if (isSuccess) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
        <span className="size-1.5 rounded-full bg-emerald-400" />
        Success
      </span>
    )
  }

  if (isFailed) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-medium text-rose-400">
        <span className="size-1.5 rounded-full bg-rose-400" />
        Failed
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-400">
      <span className="size-1.5 rounded-full bg-amber-400" />
      Pending
    </span>
  )
}

/**
 * Trigger a client-side CSV download from tabular data.
 */
export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number | undefined | null)[][]
) {
  const escapeCell = (val: string | number | undefined | null) => {
    const str = String(val ?? "")
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const csvContent = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ].join("\n")

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.setAttribute("download", filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
