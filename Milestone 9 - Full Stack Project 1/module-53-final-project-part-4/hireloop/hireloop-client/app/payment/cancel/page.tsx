"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeft, RefreshCw, ShieldAlert, X } from "lucide-react"

export default function PaymentCancelPage() {
    return (
        <div className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-[#010103] px-4 py-12 text-white">
            {/* Background ambient lighting */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 overflow-hidden"
            >
                <div className="absolute top-1/4 left-1/2 h-[380px] w-[600px] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,rgba(239,68,68,0.12)_0%,transparent_70%)] blur-3xl" />
            </div>

            <div className="relative w-full max-w-[480px] rounded-2xl border border-white/10 bg-[#0d0d12]/95 p-8 text-center shadow-2xl backdrop-blur-md sm:p-9">
                {/* 1. Amber / Red Circular Cancel Icon */}
                <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-amber-500/30 bg-[#24170e] text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.15)]">
                    <X className="size-6 stroke-[2.5]" />
                </div>

                {/* 2. PAYMENT CANCELLED Pill */}
                <div className="mt-5 inline-flex items-center rounded-full border border-amber-500/30 bg-[#22160d] px-3.5 py-1 text-[11px] font-semibold tracking-wider text-amber-300 uppercase">
                    Payment Cancelled
                </div>

                {/* 3. Heading */}
                <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-[26px]">
                    Checkout Incomplete
                </h1>

                {/* 4. Subtext 1: No Charges */}
                <p className="mt-3 text-sm text-neutral-400">
                    Your checkout session was cancelled and <span className="font-semibold text-white">no charges were made</span>.
                </p>

                {/* 5. Subtext 2: Explanation */}
                <p className="mt-2 text-xs leading-relaxed text-neutral-400">
                    If you experienced an issue during checkout or wish to select a different payment method, you can restart anytime.
                </p>

                {/* 6. Status Info Box */}
                <div className="mt-6 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#07070a] px-4 py-3 text-xs">
                    <div className="flex items-center gap-2 text-neutral-300">
                        <ShieldAlert className="size-4 shrink-0 text-amber-400" />
                        <span className="font-medium">Transaction Status</span>
                    </div>
                    <span className="rounded-md border border-amber-500/20 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                        Cancelled • Unbilled
                    </span>
                </div>

                {/* 7. Action Buttons */}
                <div className="mt-6 space-y-2.5">
                    <Link
                        href="/payment"
                        className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#5c53fe] px-6 text-sm font-semibold text-white shadow-md shadow-[#5c53fe]/30 transition-colors hover:bg-[#4d44f5]"
                    >
                        <RefreshCw className="size-4" />
                        <span>Try Payment Again</span>
                    </Link>

                    <Link
                        href="/browse-jobs"
                        className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-6 text-xs font-medium text-neutral-300 transition-colors hover:bg-white/10 hover:text-white"
                    >
                        <ArrowLeft className="size-3.5" />
                        <span>Back to Browse Jobs</span>
                    </Link>
                </div>
            </div>
        </div>
    )
}
