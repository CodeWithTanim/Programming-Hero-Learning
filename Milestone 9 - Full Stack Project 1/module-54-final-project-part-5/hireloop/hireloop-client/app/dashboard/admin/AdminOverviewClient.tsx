"use client"

import * as React from "react"
import Link from "next/link"
import { Calendar, Download, Receipt } from "lucide-react"

import {
  AdminStatCard,
  AdminTopBar,
  PaymentStatusBadge,
  downloadCsv,
} from "@/app/components/AdminShared"
import { Button } from "@/components/ui/button"
import type { PaymentRecord } from "@/lib/api/payments"
import type { UserRecord } from "@/lib/api/users"
import type { JobApplication } from "@/types/application"
import type { JobListing } from "@/types/job"

interface AdminOverviewClientProps {
  users: UserRecord[]
  jobs: JobListing[]
  payments: PaymentRecord[]
  applications: JobApplication[]
}

type TimeRange = "30d" | "7d" | "all"

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)
}

function formatDateTime(dateVal?: string | Date): string {
  if (!dateVal) return "—"
  const d = new Date(dateVal)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
}

function isWithinRange(dateVal: string | Date | undefined, range: TimeRange): boolean {
  if (range === "all" || !dateVal) return true
  const time = new Date(dateVal).getTime()
  if (Number.isNaN(time)) return true
  const days = range === "7d" ? 7 : 30
  return Date.now() - time <= days * 24 * 60 * 60 * 1000
}

export function AdminOverviewClient({
  users,
  jobs,
  payments,
  applications,
}: AdminOverviewClientProps) {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [timeRange, setTimeRange] = React.useState<TimeRange>("30d")

  const userByEmail = React.useMemo(() => {
    const map = new Map<string, UserRecord>()
    for (const u of users) {
      if (u.email) map.set(u.email.toLowerCase(), u)
    }
    return map
  }, [users])

  const metrics = React.useMemo(() => {
    const rangedUsers = users.filter((u) => isWithinRange(u.createdAt, timeRange))
    const rangedJobs = jobs.filter((j) => isWithinRange(j.createdAt, timeRange))
    const rangedPayments = payments.filter((p) =>
      isWithinRange(p.payment_date, timeRange)
    )

    const recruiterCount = users.filter((u) => {
      const r = (u.role || "").toLowerCase()
      return r === "recruiter" || r === "recuiter"
    }).length

    const companySet = new Set<string>()
    for (const u of users) {
      if (u.company?.trim()) companySet.add(u.company.trim().toLowerCase())
    }
    for (const j of jobs) {
      if (j.company?.trim()) companySet.add(j.company.trim().toLowerCase())
    }

    const totalRevenue = rangedPayments.reduce((sum, p) => {
      const paid =
        (p.payment_status || "").toLowerCase() === "paid" ||
        (p.status || "").toLowerCase() === "complete"
      if (!paid) return sum
      return sum + (typeof p.amount === "number" ? p.amount : 29)
    }, 0)

    const activeJobsCount = jobs.filter(
      (j) => (j.status || "Active").toLowerCase() === "active"
    ).length

    const userGrowthPct =
      users.length > 0
        ? `${Math.round((rangedUsers.length / users.length) * 100)}%`
        : "0%"

    const jobsGrowthPct =
      jobs.length > 0
        ? `${Math.round((rangedJobs.length / jobs.length) * 100)}%`
        : "0%"

    return {
      totalUsers: users.length,
      userGrowthPct,
      totalRecruiters: recruiterCount,
      totalCompanies: companySet.size,
      totalRevenue,
      jobsPosted: jobs.length,
      activeJobsCount,
      jobsGrowthPct,
      totalApplications: applications.length,
    }
  }, [users, jobs, payments, applications, timeRange])

  const recentTransactions = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return payments
      .filter((p) => isWithinRange(p.payment_date, timeRange))
      .filter((p) => {
        if (!q) return true
        const email = (p.customer_email || "").toLowerCase()
        const txnId = (p.payment_intent || p.sessionId || p._id || "").toLowerCase()
        const plan = (p.plan || "Pro").toLowerCase()
        const company = (
          userByEmail.get(email)?.company ||
          userByEmail.get(email)?.name ||
          ""
        ).toLowerCase()
        return (
          email.includes(q) ||
          txnId.includes(q) ||
          plan.includes(q) ||
          company.includes(q)
        )
      })
      .slice(0, 8)
  }, [payments, searchQuery, timeRange, userByEmail])

  const handleExportReport = () => {
    downloadCsv(
      `hireloop-admin-report-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "User/Recruiter",
        "Company",
        "Plan Type",
        "Status",
        "Transaction ID",
        "Date",
        "Amount (USD)",
      ],
      recentTransactions.map((p) => {
        const linkedUser = p.customer_email
          ? userByEmail.get(p.customer_email.toLowerCase())
          : undefined
        const amount = typeof p.amount === "number" ? p.amount : 29
        return [
          p.customer_email || "—",
          linkedUser?.company || linkedUser?.name || "Independent",
          p.plan || "Pro",
          p.payment_status || p.status || "paid",
          p.payment_intent || p.sessionId || p._id,
          formatDateTime(p.payment_date),
          amount.toFixed(2),
        ]
      })
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#010103] text-white">
      <AdminTopBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Global search..."
        rightLabel="Admin View"
      />

      <div className="flex w-full flex-1 flex-col gap-6 p-6 md:p-8">
        {/* Header Section */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Dashboard Overview
            </h1>
            <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
              Real-time platform performance and growth metrics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex items-center">
              <Calendar className="pointer-events-none absolute left-3 size-3.5 text-neutral-400" />
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value as TimeRange)}
                aria-label="Filter timeframe"
                className="h-9 cursor-pointer rounded-lg border border-white/10 bg-[#1a1a1f] pr-3 pl-8 text-xs font-medium text-neutral-200 focus:border-white/25 focus:outline-none"
              >
                <option value="30d">Last 30 Days</option>
                <option value="7d">Last 7 Days</option>
                <option value="all">All Time</option>
              </select>
            </div>

            <Button
              type="button"
              onClick={handleExportReport}
              className="h-9 gap-1.5 rounded-lg bg-white px-4 text-xs font-semibold text-black hover:bg-neutral-200"
            >
              <Download className="size-3.5" />
              Export Report
            </Button>
          </div>
        </div>

        {/* 5 KPI Stat Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <AdminStatCard
            title="Total Users"
            value={metrics.totalUsers.toLocaleString()}
            badge={metrics.userGrowthPct}
            badgeTone="emerald"
          />
          <AdminStatCard
            title="Total Recruiters"
            value={metrics.totalRecruiters.toLocaleString()}
            badge={
              metrics.totalUsers > 0
                ? `${Math.round((metrics.totalRecruiters / metrics.totalUsers) * 100)}%`
                : "0%"
            }
            badgeTone="emerald"
          />
          <AdminStatCard
            title="Total Companies"
            value={metrics.totalCompanies.toLocaleString()}
            badge="Active"
            badgeTone="neutral"
          />
          <AdminStatCard
            title="Platform Revenue"
            value={formatCurrency(metrics.totalRevenue)}
            badge={`${payments.length} txns`}
            badgeTone="emerald"
          />
          <AdminStatCard
            title="Jobs Posted"
            value={metrics.jobsPosted.toLocaleString()}
            badge={metrics.jobsGrowthPct}
            badgeTone="emerald"
          />
        </div>

        {/* Recent Subscription Transactions */}
        <div className="overflow-hidden rounded-xl border border-white/5 bg-[#0d0d12]">
          <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
            <h2 className="text-base font-semibold text-white">
              Recent Subscription Transactions
            </h2>
            <Link
              href="/dashboard/admin/payments"
              className="text-xs font-medium text-[#8f88ff] transition-colors hover:text-[#b4afff]"
            >
              View All Activity
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-xl border border-white/10 bg-[#15151c] text-neutral-400">
                <Receipt className="size-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-white">
                No subscription transactions yet
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                Completed Stripe checkouts and subscription payments will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e78]">
                    <th className="py-3.5 px-5">User / Recruiter</th>
                    <th className="py-3.5 px-4">Plan Type</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Transaction ID</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {recentTransactions.map((txn) => {
                    const email = txn.customer_email || "unknown@user.com"
                    const linkedUser = userByEmail.get(email.toLowerCase())
                    const orgLabel =
                      linkedUser?.company || linkedUser?.name || "Independent"
                    const rawId = txn.payment_intent || txn.sessionId || txn._id
                    const shortTxnId = rawId
                      ? `#${rawId.slice(-10).toUpperCase()}`
                      : "—"
                    const amount = typeof txn.amount === "number" ? txn.amount : 29

                    return (
                      <tr
                        key={txn._id || txn.sessionId}
                        className="transition-colors hover:bg-white/[0.02]"
                      >
                        <td className="py-4 px-5">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-white">
                              {email}
                            </span>
                            <span className="text-xs text-neutral-400">
                              {orgLabel}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-xs font-medium text-neutral-200">
                          {txn.plan || "Pro"}
                        </td>
                        <td className="py-4 px-4">
                          <PaymentStatusBadge
                            status={txn.status}
                            paymentStatus={txn.payment_status}
                          />
                        </td>
                        <td className="py-4 px-4 font-mono text-xs text-neutral-400">
                          {shortTxnId}
                        </td>
                        <td className="py-4 px-4 text-xs whitespace-nowrap text-neutral-400">
                          {formatDateTime(txn.payment_date)}
                        </td>
                        <td className="py-4 px-5 text-right text-sm font-semibold whitespace-nowrap text-white">
                          {formatCurrency(amount)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
