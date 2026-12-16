import * as React from "react"
import { getAdminPayments, getAdminUsers } from "@/lib/api/admin"
import { requireAdmin } from "@/lib/core/server"
import { AdminPaymentsClient } from "./AdminPaymentsClient"

export default async function AdminPaymentsPage() {
  await requireAdmin()
  const [payments, users] = await Promise.all([
    getAdminPayments(),
    getAdminUsers(),
  ])

  return <AdminPaymentsClient payments={payments} users={users} />
}
