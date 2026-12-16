"use client"

import * as React from "react"
import Link from "next/link"
import { Briefcase, ExternalLink, Plus, Power, Trash2 } from "lucide-react"

import { AdminStatCard, AdminTopBar } from "@/app/components/AdminShared"
import { DeleteJobDialog } from "@/app/components/DeleteJobDialog"
import { JobStatusBadge } from "@/app/components/JobStatusBadge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "@/components/ui/toast"
import { createJob, updateJob } from "@/lib/api/jobs"
import { useSession } from "@/lib/auth-client"
import type { JobApplication } from "@/types/application"
import type { JobListing } from "@/types/job"

interface AdminJobsClientProps {
  initialJobs: JobListing[]
  applications: JobApplication[]
}

function formatDate(dateVal?: string): string {
  if (!dateVal) return "—"
  const d = new Date(dateVal)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}

export function AdminJobsClient({
  initialJobs,
  applications,
}: AdminJobsClientProps) {
  const { data: session } = useSession()
  const [jobs, setJobs] = React.useState<JobListing[]>(initialJobs)
  const [nowMs] = React.useState(() => Date.now())
  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<string>("All")
  const [categoryFilter, setCategoryFilter] = React.useState<string>("All")
  const [updatingJobId, setUpdatingJobId] = React.useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<JobListing | null>(null)

  // Create Job Modal State
  const [createOpen, setCreateOpen] = React.useState(false)
  const [isCreating, setIsCreating] = React.useState(false)
  const [newTitle, setNewTitle] = React.useState("")
  const [newCompany, setNewCompany] = React.useState("")
  const [newCategory, setNewCategory] = React.useState("Engineering")
  const [newType, setNewType] = React.useState("Full-time")
  const [newLocation, setNewLocation] = React.useState("")
  const [newIsRemote, setNewIsRemote] = React.useState(false)
  const [newMinSalary, setNewMinSalary] = React.useState("")
  const [newMaxSalary, setNewMaxSalary] = React.useState("")
  const [newResponsibilities, setNewResponsibilities] = React.useState("")
  const [newRequirements, setNewRequirements] = React.useState("")
  const [newBenefits, setNewBenefits] = React.useState("")

  const categories = React.useMemo(() => {
    const set = new Set<string>()
    for (const j of jobs) {
      if (j.category?.trim()) set.add(j.category.trim())
    }
    return Array.from(set).sort()
  }, [jobs])

  const counts = React.useMemo(() => {
    let active = 0
    let closed = 0
    for (const j of jobs) {
      const s = (j.status || "Active").toLowerCase()
      if (s === "active") active++
      else closed++
    }
    return { active, closed }
  }, [jobs])

  const filteredJobs = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return jobs.filter((job) => {
      if (q) {
        const titleMatch = (job.title || "").toLowerCase().includes(q)
        const companyMatch = (job.company || "").toLowerCase().includes(q)
        const idMatch = (job._id || job.id || "").toLowerCase().includes(q)
        if (!titleMatch && !companyMatch && !idMatch) return false
      }
      if (statusFilter !== "All") {
        if ((job.status || "Active").toLowerCase() !== statusFilter.toLowerCase()) {
          return false
        }
      }
      if (categoryFilter !== "All") {
        if (
          (job.category || "").toLowerCase() !== categoryFilter.toLowerCase()
        ) {
          return false
        }
      }
      return true
    })
  }, [jobs, searchQuery, statusFilter, categoryFilter])

  const bottomMetrics = React.useMemo(() => {
    const jobsWithApps = new Set(applications.map((a) => String(a.jobId))).size
    const engagementRate =
      jobs.length > 0 ? ((jobsWithApps / jobs.length) * 100).toFixed(1) : "0.0"

    const avgAgeDays =
      jobs.length > 0
        ? Math.max(
            1,
            Math.round(
              jobs.reduce((sum, j) => {
                const t = j.createdAt ? new Date(j.createdAt).getTime() : nowMs
                const diffDays = Number.isNaN(t)
                  ? 0
                  : (nowMs - t) / (1000 * 60 * 60 * 24)
                return sum + Math.max(0, diffDays)
              }, 0) / jobs.length
            )
          )
        : 0

    return {
      engagementRate: `${engagementRate}%`,
      avgTimeToFill: `${avgAgeDays} Days`,
      totalApplications: applications.length.toLocaleString(),
    }
  }, [jobs, applications, nowMs])

  const handleToggleStatus = async (job: JobListing) => {
    const jobId = job._id || job.id
    if (!jobId) return
    const nextStatus =
      (job.status || "Active").toLowerCase() === "active" ? "Closed" : "Active"
    const prevJobs = jobs

    setUpdatingJobId(jobId)
    setJobs((prev) =>
      prev.map((j) =>
        (j._id || j.id) === jobId ? { ...j, status: nextStatus } : j
      )
    )

    try {
      await updateJob(jobId, { status: nextStatus })
      toast.success("Job Status Updated", {
        description: `"${job.title}" is now ${nextStatus}.`,
      })
    } catch (err) {
      setJobs(prevJobs)
      toast.error("Failed to update job", {
        description:
          err instanceof Error ? err.message : "Could not update job status.",
      })
    } finally {
      setUpdatingJobId(null)
    }
  }

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim() || !newCompany.trim()) {
      toast.error("Missing required fields", {
        description: "Please provide a job title and company name.",
      })
      return
    }

    setIsCreating(true)
    try {
      const createdAt = new Date().toISOString()
      const res = await createJob({
        title: newTitle,
        company: newCompany,
        category: newCategory,
        type: newType,
        location: newLocation,
        isRemote: newIsRemote,
        minSalary: newMinSalary,
        maxSalary: newMaxSalary,
        salaryPeriod: "year",
        deadline: "",
        responsibilities: newResponsibilities || "Lead core product initiatives.",
        requirements: newRequirements || "Relevant experience in the domain.",
        benefits: newBenefits || "Competitive salary and benefits.",
        status: "Active",
        postedBy: session?.user?.email || "admin@hireloop.io",
        postedByName: session?.user?.name || "Admin",
        recruiterId: session?.user?.id,
        createdAt,
      })

      const insertedId =
        (res as unknown as { insertedId?: string }).insertedId ||
        res._id ||
        res.id ||
        String(Date.now())

      const newRecord: JobListing = {
        id: insertedId,
        _id: insertedId,
        title: newTitle.trim(),
        company: newCompany.trim(),
        category: newCategory,
        type: newType,
        location: newIsRemote ? "Remote / Worldwide" : newLocation.trim() || "Remote",
        isRemote: newIsRemote,
        minSalary: newMinSalary ? Number(newMinSalary) : 0,
        maxSalary: newMaxSalary ? Number(newMaxSalary) : 0,
        responsibilities: newResponsibilities,
        requirements: newRequirements,
        benefits: newBenefits,
        status: "Active",
        applicantsCount: 0,
        createdAt,
      }

      setJobs((prev) => [newRecord, ...prev])
      setCreateOpen(false)
      setNewTitle("")
      setNewCompany("")
      setNewLocation("")
      setNewMinSalary("")
      setNewMaxSalary("")
      setNewResponsibilities("")
      setNewRequirements("")
      setNewBenefits("")
      toast.success("Job Created", {
        description: `"${newRecord.title}" has been published.`,
      })
    } catch (err) {
      toast.error("Failed to create job", {
        description:
          err instanceof Error ? err.message : "Could not create job listing.",
      })
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#010103] text-white">
      <AdminTopBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search jobs, companies, or IDs..."
        rightLabel="Admin View"
      />

      <div className="flex w-full flex-1 flex-col gap-6 p-6 md:p-8">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Manage Jobs
            </h1>
            <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
              Oversee all active listings and historical job posts across the platform.
            </p>
          </div>

          <Button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-9 gap-1.5 rounded-lg bg-white px-4 text-xs font-semibold text-black hover:bg-neutral-200"
          >
            <Plus className="size-3.5" />
            Create Job
          </Button>
        </div>

        {/* Filters & Status Counts */}
        <div className="flex flex-col gap-3 rounded-xl border border-white/5 bg-[#0d0d12] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-neutral-400">Status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="h-9 cursor-pointer rounded-lg border border-white/10 bg-[#07070a] px-3 text-xs font-medium text-neutral-200 focus:border-white/25 focus:outline-none"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Closed">Closed</option>
                <option value="Expired">Expired</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-neutral-400">
                Category
              </span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="h-9 cursor-pointer rounded-lg border border-white/10 bg-[#07070a] px-3 text-xs font-medium text-neutral-200 focus:border-white/25 focus:outline-none"
              >
                <option value="All">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setStatusFilter(statusFilter === "Active" ? "All" : "Active")
              }
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === "Active"
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-white/10 bg-[#07070a] text-neutral-400 hover:text-white"
              }`}
            >
              Active ({counts.active})
            </button>
            <button
              type="button"
              onClick={() =>
                setStatusFilter(statusFilter === "Closed" ? "All" : "Closed")
              }
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === "Closed"
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                  : "border-white/10 bg-[#07070a] text-neutral-400 hover:text-white"
              }`}
            >
              Closed ({counts.closed})
            </button>
          </div>
        </div>

        {/* Jobs Table */}
        <div className="overflow-hidden rounded-xl border border-white/5 bg-[#0d0d12]">
          {filteredJobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-xl border border-white/10 bg-[#15151c] text-neutral-400">
                <Briefcase className="size-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-white">
                No jobs found
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                Try adjusting your search query, status, or category filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e78]">
                    <th className="py-3.5 px-5">Title</th>
                    <th className="py-3.5 px-4">Company</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Date Posted</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredJobs.map((job) => {
                    const jobId = job._id || job.id || ""
                    const shortRef = jobId
                      ? `HL-${jobId.slice(-5).toUpperCase()}`
                      : "HL-00000"
                    const companyInitial = (job.company || "C")
                      .charAt(0)
                      .toUpperCase()
                    const isActive =
                      (job.status || "Active").toLowerCase() === "active"
                    const isBusy = updatingJobId === jobId

                    return (
                      <tr
                        key={jobId}
                        className="transition-colors hover:bg-white/[0.02]"
                      >
                        <td className="py-4 px-5">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-white">
                              {job.title}
                            </span>
                            <span className="text-xs text-neutral-400">
                              Ref: {shortRef}
                            </span>
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="flex size-7 shrink-0 items-center justify-center rounded-md border border-white/10 bg-[#161622] text-xs font-semibold text-white">
                              {companyInitial}
                            </div>
                            <span className="text-sm text-neutral-200">
                              {job.company}
                            </span>
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <JobStatusBadge status={job.status || "Active"} />
                        </td>

                        <td className="py-4 px-4 text-xs text-neutral-200">
                          {job.category || "General"}
                        </td>

                        <td className="py-4 px-4 text-xs whitespace-nowrap text-neutral-400">
                          {formatDate(job.createdAt)}
                        </td>

                        <td className="py-4 px-4 text-xs whitespace-nowrap text-neutral-400">
                          {job.isRemote ? "Remote" : job.type || "Full-time"}
                        </td>

                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            {jobId && (
                              <Link
                                href={`/browse-jobs/${jobId}`}
                                className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#07070a] px-2.5 py-1 text-xs font-medium text-neutral-300 transition-colors hover:border-white/20 hover:text-white"
                              >
                                <ExternalLink className="size-3" />
                                View
                              </Link>
                            )}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleStatus(job)}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                                isActive
                                  ? "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                              }`}
                            >
                              <Power className="size-3" />
                              {isActive ? "Close" : "Activate"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setDeleteTarget(job)}
                              aria-label={`Delete ${job.title}`}
                              className="inline-flex cursor-pointer items-center rounded-md border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-400 transition-colors hover:bg-rose-500/20 disabled:opacity-50"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Bottom 3 Summary Bento Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <AdminStatCard
            title="Engagement Rate"
            value={bottomMetrics.engagementRate}
            note="Listings receiving applications"
            badgeTone="emerald"
          />
          <AdminStatCard
            title="Avg. Time to Fill"
            value={bottomMetrics.avgTimeToFill}
            note="Average listing age"
            badgeTone="neutral"
          />
          <AdminStatCard
            title="Total Applications"
            value={bottomMetrics.totalApplications}
            note="Across all job categories"
            badgeTone="amber"
          />
        </div>
      </div>

      {/* Delete Job Confirmation Dialog */}
      <DeleteJobDialog
        job={deleteTarget}
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        onDeleted={(deletedId) => {
          setJobs((prev) =>
            prev.filter((j) => (j._id || j.id) !== deletedId)
          )
          setDeleteTarget(null)
        }}
      />

      {/* Create Job Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="border-white/10 bg-[#0d0d12] text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Job Listing</DialogTitle>
            <DialogDescription className="text-neutral-400">
              Publish a new job directly from the Admin Console.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateJob} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-neutral-300">
                Job Title *
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Senior Product Designer"
                className="h-9 rounded-lg border border-white/10 bg-[#07070a] px-3 text-xs text-white placeholder-neutral-500 focus:border-white/25 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  Company *
                </label>
                <input
                  type="text"
                  required
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  placeholder="e.g. Nexus Lab"
                  className="h-9 rounded-lg border border-white/10 bg-[#07070a] px-3 text-xs text-white placeholder-neutral-500 focus:border-white/25 focus:outline-none"
                />
              </div>

              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="h-9 rounded-lg border border-white/10 bg-[#07070a] px-3 text-xs text-white focus:border-white/25 focus:outline-none"
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Design">Design</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Product">Product</option>
                  <option value="Sales">Sales</option>
                  <option value="Operations">Operations</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  Employment Type
                </label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  className="h-9 rounded-lg border border-white/10 bg-[#07070a] px-3 text-xs text-white focus:border-white/25 focus:outline-none"
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Internship">Internship</option>
                </select>
              </div>

              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  Location
                </label>
                <input
                  type="text"
                  value={newLocation}
                  disabled={newIsRemote}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder={newIsRemote ? "Remote / Worldwide" : "San Francisco, CA"}
                  className="h-9 rounded-lg border border-white/10 bg-[#07070a] px-3 text-xs text-white placeholder-neutral-500 focus:border-white/25 focus:outline-none disabled:opacity-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  Min Salary (USD)
                </label>
                <input
                  type="number"
                  min={0}
                  value={newMinSalary}
                  onChange={(e) => setNewMinSalary(e.target.value)}
                  placeholder="80000"
                  className="h-9 rounded-lg border border-white/10 bg-[#07070a] px-3 text-xs text-white placeholder-neutral-500 focus:border-white/25 focus:outline-none"
                />
              </div>
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  Max Salary (USD)
                </label>
                <input
                  type="number"
                  min={0}
                  value={newMaxSalary}
                  onChange={(e) => setNewMaxSalary(e.target.value)}
                  placeholder="140000"
                  className="h-9 rounded-lg border border-white/10 bg-[#07070a] px-3 text-xs text-white placeholder-neutral-500 focus:border-white/25 focus:outline-none"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-300">
              <input
                type="checkbox"
                checked={newIsRemote}
                onChange={(e) => setNewIsRemote(e.target.checked)}
                className="rounded border-white/20 bg-[#07070a]"
              />
              Remote / Worldwide position
            </label>

            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-neutral-300">
                Responsibilities
              </label>
              <textarea
                rows={2}
                value={newResponsibilities}
                onChange={(e) => setNewResponsibilities(e.target.value)}
                placeholder="Key responsibilities for this role..."
                className="rounded-lg border border-white/10 bg-[#07070a] p-2.5 text-xs text-white placeholder-neutral-500 focus:border-white/25 focus:outline-none"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                className="border-white/10 bg-transparent text-xs text-neutral-300 hover:bg-white/5 hover:text-white"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isCreating}
                className="bg-white text-xs font-semibold text-black hover:bg-neutral-200"
              >
                {isCreating ? "Publishing..." : "Publish Job"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
