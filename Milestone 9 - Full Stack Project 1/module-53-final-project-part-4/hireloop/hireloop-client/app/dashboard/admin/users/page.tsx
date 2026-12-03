import * as React from "react"
import { getUsers } from "@/lib/api/users"
import { UsersManagementClient } from "./UsersManagementClient"

export default async function AdminUsersPage() {
  const users = await getUsers()

  return <UsersManagementClient initialUsers={users} />
}
