"use client"

import * as React from "react"
import Image from "next/image"
import {
  Bell,
  ChevronDown,
  HelpCircle,
  Search,
  Users,
} from "lucide-react"

import { UserRoleBadge } from "@/app/components/UserRoleBadge"
import { UserStatusBadge } from "@/app/components/UserStatusBadge"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import {
  deleteUserById,
  updateUserById,
  updateUserRole,
  type UserRecord,
} from "@/lib/api/users"
import type { UserRole } from "@/types/auth"

const ROLE_TOGGLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: "seeker", label: "Seeker" },
  { value: "recruiter", label: "Recruiter" },
  { value: "admin", label: "Admin" },
]

function normalizeRole(role?: string): UserRole {
  const r = (role || "seeker").toLowerCase()
  if (r === "recruiter" || r === "recuiter") return "recruiter"
  if (r === "admin") return "admin"
  return "seeker"
}

function formatJoinDate(dateVal?: string | Date): string {
  if (!dateVal) return "—"
  const d = new Date(dateVal)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}

interface StatCardProps {
  title: string
  value: number | string
  note: string
  noteClass?: string
}

function StatCard({
  title,
  value,
  note,
  noteClass = "text-neutral-400",
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-white/5 bg-[#0d0d12] p-5">
      <p className="text-xs font-medium text-neutral-400">{title}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
        {value}
      </p>
      <p className={`mt-1.5 text-xs font-medium ${noteClass}`}>{note}</p>
    </div>
  )
}

interface UserTableRowProps {
  user: UserRecord
  isUpdating: boolean
  onRoleToggle: (userId: string, nextRole: UserRole) => void
  onStatusToggle: (userId: string, nextStatus: "Active" | "Suspended") => void
  onDeleteUser: (userId: string) => void
}

function UserTableRow({
  user,
  isUpdating,
  onRoleToggle,
  onStatusToggle,
  onDeleteUser,
}: UserTableRowProps) {
  const userId = user._id || user.id || user.email
  const currentRole = normalizeRole(user.role)
  const isSuspended = (user.status || "Active").toLowerCase() === "suspended"
  const displayName = user.name || "Unnamed User"
  const initial = displayName.charAt(0).toUpperCase()

  return (
    <tr className="transition-colors hover:bg-white/[0.02]">
      {/* User Name & Avatar */}
      <td className="py-4 px-5">
        <div className="flex items-center gap-3">
          <div className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-[#161622] text-xs font-semibold text-white">
            {user.image ? (
              <Image
                src={user.image}
                alt={displayName}
                fill
                className="object-cover"
              />
            ) : (
              <span>{initial}</span>
            )}
          </div>
          <span className="text-sm font-medium text-white">{displayName}</span>
        </div>
      </td>

      {/* Email Address */}
      <td className="py-4 px-4 text-xs text-neutral-400">{user.email}</td>

      {/* Current Role Badge */}
      <td className="py-4 px-4">
        <UserRoleBadge role={currentRole} />
      </td>

      {/* Join Date */}
      <td className="py-4 px-4 text-xs text-neutral-400 whitespace-nowrap">
        {formatJoinDate(user.createdAt)}
      </td>

      {/* Status Badge */}
      <td className="py-4 px-4">
        <UserStatusBadge status={user.status} />
      </td>

      {/* Actions: Toggleable Role Buttons + Account Status + Delete */}
      <td className="py-4 px-5 text-right whitespace-nowrap">
        <div className="inline-flex items-center justify-end gap-3">
          {/* Toggleable Role Buttons (Seeker / Recruiter / Admin) */}
          <div
            role="group"
            aria-label={`Change role for ${displayName}`}
            className="inline-flex items-center rounded-lg border border-white/10 bg-[#07070a] p-0.5"
          >
            {ROLE_TOGGLE_OPTIONS.map((option) => {
              const isActive = currentRole === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={isUpdating}
                  aria-pressed={isActive}
                  onClick={() => onRoleToggle(userId, option.value)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    isActive
                      ? "bg-[#5c53fe] text-white"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>

          {/* Suspend / Activate */}
          <button
            type="button"
            disabled={isUpdating}
            onClick={() =>
              onStatusToggle(userId, isSuspended ? "Active" : "Suspended")
            }
            className={`cursor-pointer text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              isSuspended
                ? "text-emerald-400 hover:text-emerald-300"
                : "text-rose-400 hover:text-rose-300"
            }`}
          >
            {isSuspended ? "Activate" : "Suspend"}
          </button>

          {/* Delete (shown for suspended rows) */}
          {isSuspended && (
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onDeleteUser(userId)}
              className="cursor-pointer text-xs font-medium text-neutral-400 transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Delete
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}

interface UsersManagementClientProps {
  initialUsers: UserRecord[]
}

export function UsersManagementClient({
  initialUsers,
}: UsersManagementClientProps) {
  const [users, setUsers] = React.useState<UserRecord[]>(initialUsers)
  const [updatingUserId, setUpdatingUserId] = React.useState<string | null>(
    null
  )
  const [searchQuery, setSearchQuery] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState<string>("All")

  const handleRoleToggle = async (userId: string, nextRole: UserRole) => {
    const targetUser = users.find(
      (u) => (u._id || u.id || u.email) === userId
    )
    if (!targetUser || normalizeRole(targetUser.role) === nextRole) return

    const prevUsers = users
    setUpdatingUserId(userId)
    setUsers((prev) =>
      prev.map((u) =>
        (u._id || u.id || u.email) === userId ? { ...u, role: nextRole } : u
      )
    )

    try {
      await updateUserRole(userId, nextRole)
      toast.success("Role Updated", {
        description: `${targetUser.name || targetUser.email} is now a ${nextRole}.`,
      })
    } catch (err) {
      console.error("Failed to update user role:", err)
      setUsers(prevUsers)
      toast.error("Role update failed", {
        description:
          err instanceof Error ? err.message : "Could not update user role.",
      })
    } finally {
      setUpdatingUserId(null)
    }
  }

  const handleStatusToggle = async (
    userId: string,
    nextStatus: "Active" | "Suspended"
  ) => {
    const prevUsers = users
    setUpdatingUserId(userId)
    setUsers((prev) =>
      prev.map((u) =>
        (u._id || u.id || u.email) === userId ? { ...u, status: nextStatus } : u
      )
    )

    try {
      await updateUserById(userId, { status: nextStatus })
      toast.success("Account Updated", {
        description: `Account status changed to ${nextStatus}.`,
      })
    } catch (err) {
      console.error("Failed to update user status:", err)
      setUsers(prevUsers)
      toast.error("Status update failed", {
        description:
          err instanceof Error ? err.message : "Could not update account status.",
      })
    } finally {
      setUpdatingUserId(null)
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to permanently delete this user?")) {
      return
    }

    const prevUsers = users
    setUpdatingUserId(userId)
    setUsers((prev) =>
      prev.filter((u) => (u._id || u.id || u.email) !== userId)
    )

    try {
      await deleteUserById(userId)
      toast.success("User Deleted", {
        description: "User account has been permanently removed.",
      })
    } catch (err) {
      console.error("Failed to delete user:", err)
      setUsers(prevUsers)
      toast.error("Delete failed", {
        description:
          err instanceof Error ? err.message : "Could not delete user.",
      })
    } finally {
      setUpdatingUserId(null)
    }
  }

  const filteredUsers = React.useMemo(() => {
    const query = searchQuery.toLowerCase().trim()
    return users.filter((user) => {
      if (query) {
        const emailMatch = (user.email || "").toLowerCase().includes(query)
        const nameMatch = (user.name || "").toLowerCase().includes(query)
        if (!emailMatch && !nameMatch) return false
      }
      if (roleFilter !== "All") {
        return normalizeRole(user.role) === roleFilter
      }
      return true
    })
  }, [users, searchQuery, roleFilter])

  const stats = React.useMemo(() => {
    const now = Date.now()
    const oneDayMs = 24 * 60 * 60 * 1000
    let activeCount = 0
    let recruiterCount = 0
    let suspendedCount = 0
    let recentSignups = 0

    for (const user of users) {
      const isSuspended = (user.status || "Active").toLowerCase() === "suspended"
      if (isSuspended) {
        suspendedCount++
      } else {
        activeCount++
      }

      if (normalizeRole(user.role) === "recruiter") {
        recruiterCount++
      }

      if (user.createdAt) {
        const createdTime = new Date(user.createdAt).getTime()
        if (!Number.isNaN(createdTime) && now - createdTime <= oneDayMs) {
          recentSignups++
        }
      }
    }

    const suspendedPercent =
      users.length > 0
        ? ((suspendedCount / users.length) * 100).toFixed(1)
        : "0.0"

    return {
      activeCount,
      recruiterCount,
      suspendedCount,
      suspendedPercent,
      recentSignups,
    }
  }, [users])

  return (
    <div className="flex min-h-screen flex-col bg-[#010103] text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-white/5 px-6 py-3.5 md:px-8">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by email..."
            className="h-9 w-full rounded-lg border border-white/10 bg-[#0d0d12] pr-3 pl-9 text-xs text-white placeholder-neutral-500 focus:border-white/25 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-4 text-neutral-400">
          <button
            type="button"
            aria-label="Notifications"
            className="cursor-pointer transition-colors hover:text-white"
          >
            <Bell className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Help"
            className="cursor-pointer transition-colors hover:text-white"
          >
            <HelpCircle className="size-4" />
          </button>
          <div className="hidden items-center gap-1.5 border-l border-white/10 pl-4 text-xs font-medium text-neutral-300 sm:flex">
            <span>Manage Roles</span>
            <ChevronDown className="size-3.5 text-neutral-500" />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex w-full flex-1 flex-col gap-6 p-6 md:p-8">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              User Management
            </h1>
            <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
              Review, filter, and manage platform access for all users.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 cursor-pointer rounded-lg border border-white/10 bg-[#0d0d12] px-3 text-xs font-medium text-neutral-200 focus:border-white/25 focus:outline-none"
            >
              <option value="All">All Roles</option>
              <option value="seeker">Seeker</option>
              <option value="recruiter">Recruiter</option>
              <option value="admin">Admin</option>
            </select>

            <Button
              type="button"
              onClick={() => window.print()}
              className="h-9 rounded-lg bg-white px-4 text-xs font-semibold text-black hover:bg-neutral-200"
            >
              Export List
            </Button>
          </div>
        </div>

        {/* 4 Bento Stat Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            title="Total Active Users"
            value={stats.activeCount.toLocaleString()}
            note="+12% vs last month"
            noteClass="text-emerald-400"
          />
          <StatCard
            title="Recruiter Growth"
            value={stats.recruiterCount.toLocaleString()}
            note="High demand"
            noteClass="text-emerald-400"
          />
          <StatCard
            title="Suspended Accounts"
            value={stats.suspendedCount.toLocaleString()}
            note={`${stats.suspendedPercent}% of total`}
          />
          <StatCard
            title="New Signups (24h)"
            value={stats.recentSignups.toLocaleString()}
            note="Steady activity"
            noteClass="text-amber-400"
          />
        </div>

        {/* Users Data Table */}
        <div className="overflow-hidden rounded-xl border border-white/5 bg-[#0d0d12]">
          {filteredUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-xl border border-white/10 bg-[#15151c] text-neutral-400">
                <Users className="size-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-white">
                No users found
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                Try adjusting your email search or role filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    <th className="py-3.5 px-5">User Name</th>
                    <th className="py-3.5 px-4">Email Address</th>
                    <th className="py-3.5 px-4">Role</th>
                    <th className="py-3.5 px-4">Join Date</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredUsers.map((user) => {
                    const rowId = user._id || user.id || user.email
                    return (
                      <UserTableRow
                        key={rowId}
                        user={user}
                        isUpdating={updatingUserId === rowId}
                        onRoleToggle={handleRoleToggle}
                        onStatusToggle={handleStatusToggle}
                        onDeleteUser={handleDeleteUser}
                      />
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
