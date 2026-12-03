"use client"

import { useEffect } from "react"

interface ClientPaymentLoggerProps {
  sessionId: string
  data: unknown
}

export default function ClientPaymentLogger({
  sessionId,
  data,
}: ClientPaymentLoggerProps) {
  useEffect(() => {
    console.log("💳 ==========================================")
    console.log("💳 [HIRELOOP PAYMENT SUCCESS PAGE]")
    console.log("👉 Current Session ID:", sessionId)
    if (data) {
      console.log("✅ Checkout Verify Response:", data)
    } else {
      console.log(
        "ℹ️ Notice: No live checkout verify executed (You are visiting directly without a real session_id query param, or using default preview ID)."
      )
    }
    console.log("💳 ==========================================")
  }, [sessionId, data])

  return null
}
