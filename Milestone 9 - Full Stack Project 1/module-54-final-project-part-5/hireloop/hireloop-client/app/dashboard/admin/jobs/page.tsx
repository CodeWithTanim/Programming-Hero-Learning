import * as React from "react"
import { getAdminApplications, getAdminJobs } from "@/lib/api/admin"
import { requireAdmin } from "@/lib/core/server"
import { AdminJobsClient } from "./AdminJobsClient"

export default async function AdminJobsPage() {
  await requireAdmin()

  const [jobs, applications] = await Promise.all([
    getAdminJobs(),
    getAdminApplications(),
  ])

  return <AdminJobsClient initialJobs={jobs} applications={applications} />
}
