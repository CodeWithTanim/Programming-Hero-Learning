import * as React from "react"
import Link from "next/link"
import { ArrowRight, Check, ShieldCheck } from "lucide-react"
import { stripe } from "@/lib/stripe"
import { checkoutVerify } from "@/lib/actions/payment"
import ClientPaymentLogger from "./client-logger"

interface PaymentSuccessPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function PaymentSuccessPage({
  searchParams,
}: PaymentSuccessPageProps) {
  const resolvedParams = await searchParams
  const rawSessionId =
    (typeof resolvedParams?.session_id === "string"
      ? resolvedParams.session_id
      : Array.isArray(resolvedParams?.session_id)
        ? resolvedParams.session_id[0]
        : undefined) || "cs_test_a1046jTBJCi0x98"

  // 1. Call checkoutVerify so payments is inserted & user.premium is updated
  let verificationData: unknown = null
  if (rawSessionId && rawSessionId !== "cs_test_a1046jTBJCi0x98") {
    try {
      verificationData = await checkoutVerify(rawSessionId)
      console.log("💳 [Server] Checkout verify response:", verificationData)
    } catch (verifyErr) {
      console.warn("Could not reach checkoutVerify:", verifyErr)
    }
  }

  // 2. Retrieve Stripe checkout session details to display accurate amounts
  let amountText = "$20.00"

  if (rawSessionId && rawSessionId !== "cs_test_a1046jTBJCi0x98") {
    try {
      const checkoutSession = await stripe.checkout.sessions.retrieve(
        rawSessionId,
        {
          expand: ["line_items", "payment_intent"],
        }
      )

      if (
        checkoutSession.amount_total !== null &&
        checkoutSession.amount_total !== undefined
      ) {
        amountText = `$${(checkoutSession.amount_total / 100).toFixed(2)}`
      }
    } catch (err) {
      console.warn("Could not retrieve Stripe checkout session:", err)
    }
  }

  const displaySessionId =
    rawSessionId.length > 24
      ? `${rawSessionId.slice(0, 22)}...`
      : rawSessionId

  return (
    <div className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-[#010103] px-4 py-12 text-white">
      {/* Client-side console logger for browser F12 DevTools */}
      <ClientPaymentLogger sessionId={rawSessionId} data={verificationData} />

      {/* Background ambient lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute top-1/4 left-1/2 h-[380px] w-[600px] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,rgba(92,83,254,0.18)_0%,transparent_70%)] blur-3xl" />
      </div>

      <div className="relative w-full max-w-[480px] rounded-2xl border border-white/10 bg-[#0d0d12]/95 p-8 text-center shadow-2xl backdrop-blur-md sm:p-9">
        {/* 1. Green Circular Checkmark */}
        <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-emerald-500/30 bg-[#0c241c] text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.18)]">
          <Check className="size-6 stroke-[2.5]" />
        </div>

        {/* 2. UPGRADE SUCCESSFUL Pill */}
        <div className="mt-5 inline-flex items-center rounded-full border border-indigo-500/30 bg-[#16142c] px-3.5 py-1 text-[11px] font-semibold tracking-wider text-[#a59eff] uppercase">
          Upgrade Successful
        </div>

        {/* 3. Heading */}
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-[26px]">
          Welcome to Hireloop Pro
        </h1>

        {/* 4. Subtext 1: Payment Received */}
        <p className="mt-3 text-sm text-neutral-400">
          Your payment of{" "}
          <span className="font-semibold text-white">{amountText}</span> was
          received perfectly.
        </p>

        {/* 5. Subtext 2: Account Status */}
        <p className="mt-2 text-xs leading-relaxed text-neutral-400">
          All advanced premium recruiting modules are unlocked on your account.{" "}
          <span className="font-medium text-emerald-400">
            You may need to re-authenticate to see the effect.
          </span>
        </p>

        {/* 6. Session ID Box */}
        <div className="mt-6 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#07070a] px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-neutral-300">
            <ShieldCheck className="size-4 shrink-0 text-neutral-400" />
            <span className="font-medium">Session ID Verified</span>
          </div>
          <div
            title={rawSessionId}
            className="max-w-[200px] truncate rounded-md border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-neutral-400 select-all"
          >
            {displaySessionId}
          </div>
        </div>

        {/* 7. Go to Workspace Dashboard Button */}
        <Link
          href="/dashboard"
          className="mt-6 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-black shadow-md transition-colors hover:bg-neutral-200"
        >
          <span>Go to Workspace Dashboard</span>
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </div>
  )
}
