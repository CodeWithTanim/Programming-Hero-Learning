"use client"

import React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, CreditCard, Lock, ShieldCheck, Sparkles } from "lucide-react"
import { useSession } from "@/lib/auth-client"

export default function PaymentPage() {
    const router = useRouter()
    const { data: session } = useSession()
    const userEmail = session?.user?.email || "msrtanim@gmail.com"

    const handleBack = () => {
        if (typeof window !== "undefined" && window.history.length > 1) {
            router.back()
        } else {
            router.push("/browse-jobs")
        }
    }

    return (
        <div className="relative flex min-h-[calc(100vh-80px)] items-center justify-center overflow-hidden bg-[#010103] px-4 py-12 text-white sm:px-6 lg:px-8">
            {/* Background ambient lighting */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
            >
                <div className="absolute top-0 left-1/2 h-[500px] w-[800px] -translate-x-1/2 -translate-y-1/3 bg-[radial-gradient(ellipse_at_center,rgba(92,83,254,0.18)_0%,rgba(0,140,255,0.08)_40%,transparent_70%)] blur-3xl" />
                <div className="absolute bottom-0 right-1/4 h-[350px] w-[500px] bg-[radial-gradient(ellipse_at_center,rgba(92,83,254,0.08)_0%,transparent_70%)] blur-3xl" />
            </div>

            <div className="relative w-full max-w-3xl">
                {/* Top Header: Back Arrow + Hireloop Brand */}
                <div className="mb-8">
                    <button
                        type="button"
                        onClick={handleBack}
                        className="group inline-flex cursor-pointer items-center gap-3 text-neutral-300 transition-colors hover:text-white"
                    >
                        <div className="flex size-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 transition-all group-hover:border-white/20 group-hover:bg-white/10 group-hover:-translate-x-0.5">
                            <ArrowLeft className="size-4" />
                        </div>
                        <span className="text-lg font-bold tracking-tight text-white">Hireloop</span>
                    </button>
                </div>

                {/* Main Sleek Checkout Card */}
                <div className="rounded-3xl border border-white/[0.08] bg-[#0c0c10]/90 p-8 shadow-[0_24px_80px_rgba(0,0,0,0.8)] backdrop-blur-xl ring-1 ring-white/[0.04] sm:p-10 lg:p-12">
                    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-14">
                        {/* Left Column: Order Summary */}
                        <div className="flex flex-col justify-between space-y-6">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="size-1.5 rounded-full bg-[#5c53fe]" />
                                    <h2 className="text-[11px] font-bold tracking-[0.12em] text-neutral-400 uppercase">
                                        ORDER SUMMARY
                                    </h2>
                                </div>

                                <div className="mt-8 flex items-start justify-between">
                                    <div className="space-y-1">
                                        <h3 className="text-lg font-bold text-white">
                                            Hireloop Pro Plan
                                        </h3>
                                        <div className="inline-flex items-center gap-1.5 text-xs text-neutral-400">
                                            <Sparkles className="size-3 text-[#a59eff]" />
                                            <span>Access to all features</span>
                                        </div>
                                    </div>
                                    <span className="text-lg font-bold text-white">$20.00</span>
                                </div>
                            </div>

                            <div className="space-y-4 pt-6">
                                <div className="h-px w-full bg-gradient-to-r from-transparent via-white/15 to-transparent" />

                                <div className="flex items-center justify-between pt-2">
                                    <span className="text-base font-bold text-neutral-300">Total</span>
                                    <div className="text-right">
                                        <span className="text-2xl font-extrabold tracking-tight text-white">
                                            $20.00
                                        </span>
                                        <span className="block text-[11px] text-neutral-500">One-time payment</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Payment Method & Stripe Button */}
                        <div className="space-y-5">
                            <div className="flex items-center justify-between">
                                <h2 className="text-base font-bold text-white">Payment method</h2>
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                                    <ShieldCheck className="size-3.5" />
                                    <span>Encrypted</span>
                                </span>
                            </div>

                            {/* Card Container Box */}
                            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#141418] shadow-inner transition-colors hover:border-white/15">
                                {/* Active Card Tab Header */}
                                <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#1e1e24] px-4 py-3 text-xs font-semibold text-white">
                                    <div className="flex items-center gap-2.5">
                                        <CreditCard className="size-4 text-[#5c53fe]" />
                                        <span>Card</span>
                                    </div>
                                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                                        Direct Gateway
                                    </span>
                                </div>

                                {/* Redirect Notice Body */}
                                <div className="p-4.5 text-xs leading-relaxed text-neutral-300">
                                    You&apos;ll be redirected to Stripe&apos;s secure checkout to complete your payment. Card details are never stored on Hireloop.
                                </div>

                                {/* Card Brands */}
                                <div className="flex items-center gap-1.5 border-t border-white/[0.05] bg-black/20 px-4 py-2 text-[10px] font-mono text-neutral-400">
                                    <span className="rounded bg-white/5 px-1.5 py-0.5">VISA</span>
                                    <span className="rounded bg-white/5 px-1.5 py-0.5">MASTERCARD</span>
                                    <span className="rounded bg-white/5 px-1.5 py-0.5">AMEX</span>
                                    <span className="rounded bg-white/5 px-1.5 py-0.5">APPLE PAY</span>
                                </div>
                            </div>

                            {/* Pay Button submitting to Stripe Checkout */}
                            <form action="/api/checkout_sessions" method="POST" className="pt-1">
                                <button
                                    type="submit"
                                    className="group relative flex h-12 w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#0084ff] to-[#00a2ff] px-6 text-sm font-semibold text-white shadow-[0_6px_24px_rgba(0,140,255,0.38)] transition-all duration-200 hover:from-[#0074e6] hover:to-[#0092e6] hover:shadow-[0_8px_30px_rgba(0,140,255,0.52)] active:scale-[0.98]"
                                >
                                    <Lock className="size-3.5 transition-transform group-hover:scale-110" />
                                    <span>Pay $20.00</span>
                                </button>
                            </form>

                            {/* Security & User Session Meta */}
                            <div className="space-y-2 pt-1 text-center">
                                <div className="flex items-center justify-center gap-1.5 text-xs text-neutral-400">
                                    <Lock className="size-3 text-neutral-500" />
                                    <span>Powered by <strong className="font-semibold text-neutral-300">Stripe</strong></span>
                                </div>

                                {userEmail && (
                                    <p className="text-[11px] font-mono text-neutral-500">
                                        {userEmail}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
