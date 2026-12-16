import * as React from "react"
import { getAdminUsers } from "@/lib/api/admin"
import { requireAdmin } from "@/lib/core/server"
import { UsersManagementClient } from "./UsersManagementClient"

export default async function AdminUsersPage() {
  await requireAdmin()
  const users = await getAdminUsers()

  return <UsersManagementClient initialUsers={users} />
}
