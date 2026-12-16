import * as React from "react"
import {
  getAdminApplications,
  getAdminJobs,
  getAdminPayments,
  getAdminUsers,
} from "@/lib/api/admin"
import { requireAdmin } from "@/lib/core/server"
import { AdminOverviewClient } from "./AdminOverviewClient"

export default async function AdminDashboardPage() {
  await requireAdmin()

  const [users, jobs, payments, applications] = await Promise.all([
    getAdminUsers(),
    getAdminJobs(),
    getAdminPayments(),
    getAdminApplications(),
  ])

  return (
    <AdminOverviewClient
      users={users}
      jobs={jobs}
      payments={payments}
      applications={applications}
    />
  )
}
