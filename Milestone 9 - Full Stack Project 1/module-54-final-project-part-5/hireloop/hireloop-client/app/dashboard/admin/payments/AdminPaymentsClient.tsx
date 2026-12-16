"use client"

import * as React from "react"
import { Download, Filter, Receipt } from "lucide-react"

import {
  AdminStatCard,
  AdminTopBar,
  PaymentStatusBadge,
  downloadCsv,
} from "@/app/components/AdminShared"
import { Button } from "@/components/ui/button"
import type { PaymentRecord } from "@/lib/api/payments"
import type { UserRecord } from "@/lib/api/users"

interface AdminPaymentsClientProps {
  payments: PaymentRecord[]
  users: UserRecord[]
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

function formatDateWithRelative(dateVal?: string | Date): {
  date: string
  relative: string
} {
  if (!dateVal) return { date: "—", relative: "" }
  const d = new Date(dateVal)
  if (Number.isNaN(d.getTime())) return { date: "—", relative: "" }

  const date = d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })

  const diffMs = Date.now() - d.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  let relative = "Just now"
  if (diffDays >= 1) {
    relative = `${diffDays} ${diffDays === 1 ? "day" : "days"} ago`
  } else if (diffHours >= 1) {
    relative = `${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`
  } else if (diffMins >= 1) {
    relative = `${diffMins}m ago`
  }

  return { date, relative }
}

function getNormalizedStatus(p: PaymentRecord): "success" | "pending" | "failed" {
  const raw = (p.payment_status || p.status || "").toLowerCase()
  if (raw === "paid" || raw === "complete" || raw === "success") return "success"
  if (raw === "failed" || raw === "expired" || raw === "canceled") return "failed"
  return "pending"
}

export function AdminPaymentsClient({
  payments,
  users,
}: AdminPaymentsClientProps) {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<string>("all")

  const metrics = React.useMemo(() => {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    let totalRevenue = 0
    let monthlyRevenue = 0
    let enterpriseTxns = 0

    for (const p of payments) {
      const amount = typeof p.amount === "number" ? p.amount : 29
      if (getNormalizedStatus(p) === "success") {
        totalRevenue += amount
        if (p.payment_date) {
          const d = new Date(p.payment_date)
          if (
            !Number.isNaN(d.getTime()) &&
            d.getMonth() === currentMonth &&
            d.getFullYear() === currentYear
          ) {
            monthlyRevenue += amount
          }
        }
      }
      if ((p.plan || "").toLowerCase().includes("enterprise")) {
        enterpriseTxns++
      }
    }

    const activeProUsers = users.filter(
      (u) =>
        Boolean(u.premium || u.isPremium) ||
        (u.plan || "").toLowerCase() === "pro"
    ).length

    const activeEnterpriseUsers = users.filter(
      (u) => (u.plan || "").toLowerCase() === "enterprise"
    ).length

    return {
      totalRevenue,
      monthlyRevenue,
      activeProUsers,
      activeEnterpriseUsers: activeEnterpriseUsers || enterpriseTxns,
    }
  }, [payments, users])

  const filteredPayments = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return payments.filter((p) => {
      if (statusFilter !== "all" && getNormalizedStatus(p) !== statusFilter) {
        return false
      }
      if (q) {
        const email = (p.customer_email || "").toLowerCase()
        const txnId = (p.payment_intent || p.sessionId || p._id || "").toLowerCase()
        const plan = (p.plan || "Pro").toLowerCase()
        if (!email.includes(q) && !txnId.includes(q) && !plan.includes(q)) {
          return false
        }
      }
      return true
    })
  }, [payments, searchQuery, statusFilter])

  const handleExportCsv = () => {
    downloadCsv(
      `hireloop-payments-${new Date().toISOString().slice(0, 10)}.csv`,
      ["User Email", "Plan", "Status", "Amount (USD)", "Transaction ID", "Date"],
      filteredPayments.map((p) => {
        const amount = typeof p.amount === "number" ? p.amount : 29
        const { date } = formatDateWithRelative(p.payment_date)
        return [
          p.customer_email || "—",
          p.plan || "Pro",
          getNormalizedStatus(p),
          amount.toFixed(2),
          p.payment_intent || p.sessionId || p._id,
          date,
        ]
      })
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#010103] text-white">
      <AdminTopBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search transactions, users, or IDs..."
        rightLabel="Admin View"
      />

      <div className="flex w-full flex-1 flex-col gap-6 p-6 md:p-8">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Payments & Subscriptions
          </h1>
          <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
            Comprehensive overview of platform revenue and active subscriptions.
          </p>
        </div>

        {/* 4 KPI Stat Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AdminStatCard
            title="Total Revenue"
            value={formatCurrency(metrics.totalRevenue)}
            badge="+12.4%"
            badgeTone="emerald"
          />
          <AdminStatCard
            title="Monthly Revenue"
            value={formatCurrency(metrics.monthlyRevenue)}
            badge="+8.1%"
            badgeTone="emerald"
          />
          <AdminStatCard
            title="Active Pro Users"
            value={metrics.activeProUsers.toLocaleString()}
            badge="Premium"
            badgeTone="amber"
          />
          <AdminStatCard
            title="Active Enterprise Users"
            value={metrics.activeEnterpriseUsers.toLocaleString()}
            badge="Enterprise"
            badgeTone="emerald"
          />
        </div>

        {/* Recent Transactions Table */}
        <div className="overflow-hidden rounded-xl border border-white/5 bg-[#0d0d12]">
          <div className="flex flex-col gap-3 border-b border-white/5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-semibold text-white">
              Recent Transactions
            </h2>

            <div className="flex items-center gap-2.5">
              <div className="relative flex items-center">
                <Filter className="pointer-events-none absolute left-3 size-3.5 text-neutral-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter transactions by status"
                  className="h-9 cursor-pointer rounded-lg border border-white/10 bg-[#07070a] pr-3 pl-8 text-xs font-medium text-neutral-200 focus:border-white/25 focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="success">Success</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                </select>
              </div>

              <Button
                type="button"
                onClick={handleExportCsv}
                className="h-9 gap-1.5 rounded-lg bg-white px-4 text-xs font-semibold text-black hover:bg-neutral-200"
              >
                <Download className="size-3.5" />
                Export CSV
              </Button>
            </div>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-xl border border-white/10 bg-[#15151c] text-neutral-400">
                <Receipt className="size-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-white">
                No transactions found
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                Try adjusting your search or status filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e78]">
                    <th className="py-3.5 px-5">User Email</th>
                    <th className="py-3.5 px-4">Plan</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Amount</th>
                    <th className="py-3.5 px-4">Transaction ID</th>
                    <th className="py-3.5 px-5 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredPayments.map((txn) => {
                    const amount = typeof txn.amount === "number" ? txn.amount : 29
                    const rawId = txn.payment_intent || txn.sessionId || txn._id
                    const txnDisplay = rawId
                      ? `TXN-${rawId.slice(-9).toUpperCase()}`
                      : "—"
                    const { date, relative } = formatDateWithRelative(
                      txn.payment_date
                    )

                    return (
                      <tr
                        key={txn._id || txn.sessionId}
                        className="transition-colors hover:bg-white/[0.02]"
                      >
                        <td className="py-4 px-5 text-sm font-medium text-white">
                          {txn.customer_email || "—"}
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
                        <td className="py-4 px-4 text-sm font-semibold whitespace-nowrap text-white">
                          {formatCurrency(amount)}
                        </td>
                        <td className="py-4 px-4 font-mono text-xs text-neutral-400">
                          {txnDisplay}
                        </td>
                        <td className="py-4 px-5 text-right text-xs whitespace-nowrap text-neutral-400">
                          <span>{date}</span>
                          {relative && (
                            <span className="ml-1.5 text-neutral-500">
                              • {relative}
                            </span>
                          )}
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
