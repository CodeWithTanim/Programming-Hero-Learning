"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Bell,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  HelpCircle,
  Mail,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { getPayments, type PaymentRecord } from "@/lib/api/payments"
import { getUserPremiumById } from "@/lib/api/users"
import { useSession } from "@/lib/auth-client"

export default function SeekerBillingPage() {
  const router = useRouter()
  const { data: session } = useSession()

  // State
  const [payments, setPayments] = React.useState<PaymentRecord[]>([])
  const [isPremium, setIsPremium] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(true)
  const [searchFilter, setSearchFilter] = React.useState("")

  // 1. Fetch user premium status and real billing history from database
  React.useEffect(() => {
    const fetchBillingData = async () => {
      setIsLoading(true)
      try {
        const userId = session?.user?.id
        const userEmail = session?.user?.email

        const [premiumData, paymentsData] = await Promise.all([
          userId ? getUserPremiumById(userId) : Promise.resolve(null),
          getPayments({ userId, email: userEmail }),
        ])

        const hasPremium = Boolean(
          premiumData?.premium ||
          premiumData?.isPremium ||
          premiumData?.result?.premium ||
          paymentsData.length > 0
        )
        setIsPremium(hasPremium)
        setPayments(paymentsData)
      } catch (err) {
        console.error("Failed to fetch billing data:", err)
      } finally {
        setIsLoading(false)
      }
    }

    if (session?.user) {
      fetchBillingData()
    }
  }, [session?.user])

  // Calculate Next Billing Date from the most recent real payment
  const nextBillingDateText = React.useMemo(() => {
    if (payments.length > 0 && payments[0].payment_date) {
      const lastDate = new Date(payments[0].payment_date)
      const nextDate = new Date(lastDate)
      nextDate.setDate(nextDate.getDate() + 30)
      return nextDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    }
    // Fallback next month date
    const d = new Date()
    d.setDate(d.getDate() + 30)
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }, [payments])

  // Filter payments by search input
  const filteredPayments = React.useMemo(() => {
    if (!searchFilter.trim()) return payments
    const query = searchFilter.toLowerCase().trim()
    return payments.filter((p) => {
      const matchId = (p.payment_intent || p.sessionId || p._id || "").toLowerCase().includes(query)
      const matchStatus = (p.payment_status || p.status || "").toLowerCase().includes(query)
      const matchEmail = (p.customer_email || "").toLowerCase().includes(query)
      return matchId || matchStatus || matchEmail
    })
  }, [payments, searchFilter])

  // PDF Export Handler
  const handleExportPDF = () => {
    if (payments.length === 0) {
      toast.info("No Transactions", {
        description: "You have no billing records to export yet.",
      })
      return
    }
    window.print()
  }

  // Format Date helper
  const formatDate = (dateVal: string | Date | undefined) => {
    if (!dateVal) return "Recently"
    const d = new Date(dateVal)
    if (isNaN(d.getTime())) return String(dateVal)
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  // Format Transaction ID helper
  const formatTransactionId = (intent?: string, sessionId?: string, id?: string) => {
    const raw = intent || sessionId || id || "TRX-UNKNOWN"
    if (raw.startsWith("pi_")) {
      return `TRX-${raw.slice(3, 9).toUpperCase()}-HL`
    }
    if (raw.startsWith("cs_")) {
      return `TRX-${raw.slice(8, 14).toUpperCase()}-HL`
    }
    return `TRX-${raw.slice(0, 6).toUpperCase()}-HL`
  }

  const cardHolderName = (session?.user?.name || "ALEXANDER SEEKER").toUpperCase()

  return (
    <div className="flex flex-col gap-8 p-6 md:p-8 max-w-7xl">
      {/* 1. Header with Search and Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Subscription &amp; Billing
          </h1>
          <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
            Manage your professional tier features, recurring payments, and billing history.
          </p>
        </div>

        {/* Top Search Bar */}
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search invoices or plans..."
            className="w-full rounded-xl border border-white/10 bg-[#0d0d12] py-2.5 pr-4 pl-10 text-xs text-white placeholder-neutral-500 transition-colors focus:border-white/30 focus:outline-none"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner className="size-7 text-neutral-400" />
        </div>
      ) : (
        <>
          {/* 2. Top 2-Column Grid: Current Plan Box (Left) + Payment Method Box (Right) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
            {/* Left Card: Current Plan */}
            <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-6 md:p-7 shadow-2xl lg:col-span-7 flex flex-col justify-between">
              <div>
                {/* Plan Header */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold tracking-wider text-neutral-300 uppercase">
                      Current Plan
                    </span>
                    <h2 className="mt-3 text-xl font-bold text-white sm:text-2xl">
                      {isPremium ? "Professional Tier" : "Free Plan"}
                    </h2>
                    <p className="mt-1 text-xs text-neutral-400">
                      {isPremium
                        ? "Unlock global job insights and unlimited applications."
                        : "Limited to 3 job applications. Upgrade for unlimited access."}
                    </p>
                  </div>

                  {/* Price */}
                  <div className="text-right shrink-0">
                    <div className="flex items-baseline justify-end gap-1">
                      <span className="text-2xl font-bold text-white sm:text-3xl">
                        {isPremium ? "$20" : "$0"}
                      </span>
                      <span className="text-xs text-neutral-400">/mo</span>
                    </div>
                    {isPremium && (
                      <p className="mt-1 text-[11px] text-neutral-400">
                        Next billing date: {nextBillingDateText}
                      </p>
                    )}
                  </div>
                </div>

                {/* Features 2x2 Grid */}
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2 border-t border-white/5">
                  <div className="flex items-center gap-2.5 text-xs text-neutral-200">
                    <div className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                      <CheckCircle2 className="size-3.5" />
                    </div>
                    <span>Unlimited Applications</span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs text-neutral-200">
                    <div className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                      <CheckCircle2 className="size-3.5" />
                    </div>
                    <span>Premium Job Insights</span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs text-neutral-200">
                    <div className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                      <CheckCircle2 className="size-3.5" />
                    </div>
                    <span>Priority Candidate Badge</span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs text-neutral-200">
                    <div className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                      <CheckCircle2 className="size-3.5" />
                    </div>
                    <span>Direct Recruiter Messaging</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-7 flex items-center gap-3 pt-4 border-t border-white/5">
                <Button
                  onClick={() => router.push("/payment")}
                  className="cursor-pointer rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-black transition-colors hover:bg-neutral-200 shadow-sm"
                >
                  {isPremium ? "Change Plan" : "Upgrade Plan"}
                </Button>

                <Button
                  variant="outline"
                  onClick={() => router.push("/payment")}
                  className="cursor-pointer rounded-xl border border-white/10 bg-[#14141c] px-4 py-2.5 text-xs font-medium text-neutral-300 transition-colors hover:bg-[#1e1e2a] hover:text-white"
                >
                  Manage Plan
                </Button>
              </div>
            </div>

            {/* Right Card: Payment Method */}
            <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-6 md:p-7 shadow-2xl lg:col-span-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-white">
                    Payment Method
                  </h2>
                  <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-neutral-400 uppercase">
                    Secure by Stripe
                  </span>
                </div>

                {/* Credit Card Graphic matching Screenshot */}
                <div className="mt-5 relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-tr from-[#0e0720] via-[#240c3b] to-[#420f66] p-5.5 text-white shadow-xl">
                  {/* Subtle Background Glow Lines */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-6 -bottom-10 h-36 w-36 rounded-full bg-fuchsia-500/20 blur-2xl"
                  />

                  {/* Card Top: Chip and Brand */}
                  <div className="flex items-center justify-between">
                    {/* Metallic Chip */}
                    <div className="grid size-9 grid-cols-2 gap-0.5 rounded-md border border-amber-300/40 bg-amber-400/80 p-1 shadow-inner">
                      <div className="rounded-xs border border-amber-600/30" />
                      <div className="rounded-xs border border-amber-600/30" />
                      <div className="rounded-xs border border-amber-600/30" />
                      <div className="rounded-xs border border-amber-600/30" />
                    </div>

                    {/* Visa / Card Brand Logo */}
                    <span className="text-base font-black italic tracking-wider text-white">
                      VISA
                    </span>
                  </div>

                  {/* Card Number */}
                  <div className="mt-6 font-mono text-base tracking-[0.25em] text-neutral-100 sm:text-lg">
                    •••• •••• •••• 4242
                  </div>

                  {/* Card Bottom: Holder Name & Expiry */}
                  <div className="mt-5 flex items-end justify-between text-xs">
                    <div>
                      <p className="text-[9px] font-medium tracking-wider text-neutral-400 uppercase">
                        Card Holder
                      </p>
                      <p className="mt-0.5 font-semibold tracking-wide text-neutral-100">
                        {cardHolderName}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[9px] font-medium tracking-wider text-neutral-400 uppercase">
                        Expires
                      </p>
                      <p className="mt-0.5 font-semibold text-neutral-100">
                        12/28
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Add New Payment Method Link */}
              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={() => router.push("/payment")}
                  className="cursor-pointer text-xs font-medium text-neutral-400 transition-colors hover:text-white"
                >
                  + Add New Payment Method
                </button>
              </div>
            </div>
          </div>

          {/* 3. Middle Section: Billing History */}
          <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-6 md:p-7 shadow-2xl">
            <div className="flex items-center justify-between pb-4">
              <h2 className="text-base font-semibold text-white">
                Billing History
              </h2>

              <button
                type="button"
                onClick={handleExportPDF}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-neutral-400 transition-colors hover:text-white"
              >
                <Download className="size-3.5" />
                <span>Export PDF</span>
              </button>
            </div>

            {/* Table */}
            {filteredPayments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="flex size-12 items-center justify-center rounded-xl border border-white/10 bg-[#161622] text-neutral-400">
                  <Receipt className="size-5" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-white">
                  No billing history recorded yet
                </h3>
                <p className="mt-1 max-w-sm text-xs text-neutral-400">
                  When you make a subscription payment or upgrade to Hireloop Pro, your transaction receipts will appear here.
                </p>
                {!isPremium && (
                  <Button
                    size="sm"
                    onClick={() => router.push("/payment")}
                    className="mt-4 bg-white text-xs font-semibold text-black hover:bg-neutral-200"
                  >
                    Upgrade to Pro Plan
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-neutral-400">
                      <th className="py-3 font-medium">Date</th>
                      <th className="py-3 font-medium">Plan</th>
                      <th className="py-3 font-medium">Amount</th>
                      <th className="py-3 font-medium">Transaction ID</th>
                      <th className="py-3 text-right font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredPayments.map((payment) => {
                      const displayDate = formatDate(payment.payment_date)
                      const trxId = formatTransactionId(
                        payment.payment_intent,
                        payment.sessionId,
                        payment._id
                      )
                      const isPaid = (payment.payment_status || payment.status) === "paid" || payment.status === "complete"

                      return (
                        <tr
                          key={payment._id || payment.sessionId}
                          className="transition-colors hover:bg-white/[0.02]"
                        >
                          <td className="py-4 text-neutral-300 font-medium whitespace-nowrap">
                            {displayDate}
                          </td>
                          <td className="py-4 text-white font-medium whitespace-nowrap">
                            {payment.plan || "Professional Tier"}
                          </td>
                          <td className="py-4 text-neutral-200 font-semibold whitespace-nowrap">
                            ${payment.amount ? (payment.amount / 100).toFixed(2) : "20.00"}
                          </td>
                          <td className="py-4 font-mono text-[11px] text-neutral-400 whitespace-nowrap">
                            {trxId}
                          </td>
                          <td className="py-4 text-right whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                isPaid
                                  ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                                  : "border border-amber-500/30 bg-amber-500/10 text-amber-400"
                              }`}
                            >
                              <span className="size-1.5 rounded-full bg-current" />
                              <span>{isPaid ? "Paid" : "Pending"}</span>
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 4. Bottom Banner: Help Box */}
          <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-6 md:p-7 shadow-2xl flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">
                Need help with your invoice?
              </h3>
              <p className="mt-1 text-xs text-neutral-400">
                Our support team is available 24/7 to help you resolve any payment issues or clarify billing details.
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <Button
                variant="outline"
                onClick={() => router.push("/contact")}
                className="cursor-pointer rounded-xl border border-white/10 bg-[#161622] px-4 py-2 text-xs font-medium text-white hover:bg-[#20202e]"
              >
                Contact Support
              </Button>
              <Link
                href="/terms"
                className="text-xs text-neutral-400 transition-colors hover:text-white"
              >
                Read Refund Policy
              </Link>
            </div>
          </div>

          {/* 5. Footer */}
          <div className="flex flex-col gap-2 pt-2 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 HireLoop Inc. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <Link href="/terms" className="hover:text-neutral-400 transition-colors">
                Terms of Service
              </Link>
              <Link href="/privacy" className="hover:text-neutral-400 transition-colors">
                Privacy Policy
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
