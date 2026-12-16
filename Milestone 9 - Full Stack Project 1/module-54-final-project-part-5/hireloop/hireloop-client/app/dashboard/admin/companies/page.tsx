import * as React from "react"
import { getAdminJobs, getAdminUsers } from "@/lib/api/admin"
import { requireAdmin } from "@/lib/core/server"
import { AdminCompaniesClient } from "./AdminCompaniesClient"

export default async function AdminCompaniesPage() {
  await requireAdmin()
  const [users, jobs] = await Promise.all([getAdminUsers(), getAdminJobs()])

  return <AdminCompaniesClient users={users} jobs={jobs} />
}
