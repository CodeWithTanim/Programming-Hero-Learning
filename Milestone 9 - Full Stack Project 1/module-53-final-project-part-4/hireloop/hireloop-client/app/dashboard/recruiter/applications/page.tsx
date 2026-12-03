"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Mail,
  MoreVertical,
  Plus,
  Search,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
  XCircle,
} from "lucide-react"

import { ApplicationStatusBadge } from "@/app/components/ApplicationStatusBadge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import {
  APPLICATION_STATUS_OPTIONS,
  computeApplicationStats,
  formatDisplayDate,
  getApplicantInitial,
  matchesStatusFilter,
} from "@/lib/applications-utils"
import {
  deleteApplication,
  getApplicationsByJobIds,
  updateApplicationStatus,
} from "@/lib/api/applications"
import { getJobs } from "@/lib/api/jobs"
import { useSession } from "@/lib/auth-client"
import type { ApplicationStatus, JobApplication } from "@/types/application"
import type { JobListing } from "@/types/job"

export default function RecruiterApplicationsPage() {
  const router = useRouter()
  const { data: session } = useSession()

  // State
  const [jobs, setJobs] = React.useState<JobListing[]>([])
  const [applications, setApplications] = React.useState<JobApplication[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  // Filters State
  const [searchQuery, setSearchQuery] = React.useState("")
  const [selectedJobId, setSelectedJobId] = React.useState<string>("All")
  const [selectedStatus, setSelectedStatus] = React.useState<string>("All")

  // Selected Application for Review Modal
  const [selectedApplication, setSelectedApplication] =
    React.useState<JobApplication | null>(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = React.useState(false)

  // 1. Fetch this recruiter's jobs, then fetch all matching applications
  const fetchRecruiterData = React.useCallback(async () => {
    if (!session?.user?.email) return
    setIsLoading(true)

    try {
      // 1. Get recruiter's jobs
      const recruiterJobs = await getJobs(session.user.email)
      setJobs(recruiterJobs)

      const jobIds = recruiterJobs
        .map((j) => j._id || j.id)
        .filter(Boolean) as string[]

      if (jobIds.length === 0) {
        setApplications([])
        setIsLoading(false)
        return
      }

      // 2. Fetch applications across all of this recruiter's jobs
      const apps = await getApplicationsByJobIds(jobIds)
      setApplications(apps)
    } catch (err) {
      console.error("Failed to load recruiter applications:", err)
      toast.error("Error", {
        description: "Failed to load applications from database.",
      })
    } finally {
      setIsLoading(false)
    }
  }, [session?.user?.email])

  React.useEffect(() => {
    fetchRecruiterData()
  }, [fetchRecruiterData])

  // Status Change Handler (Optimistic UI)
  const handleStatusChange = async (appId: string, nextStatus: ApplicationStatus) => {
    setIsUpdatingStatus(true)
    const prevApps = [...applications]

    // Optimistic update
    setApplications((prev) =>
      prev.map((app) =>
        (app._id || app.id) === appId ? { ...app, status: nextStatus } : app
      )
    )

    if (selectedApplication && (selectedApplication._id || selectedApplication.id) === appId) {
      setSelectedApplication({ ...selectedApplication, status: nextStatus })
    }

    try {
      await updateApplicationStatus(appId, nextStatus)
      toast.success("Status Updated", {
        description: `Candidate marked as "${nextStatus}".`,
      })
    } catch (err) {
      console.error("Failed to update status:", err)
      // Rollback
      setApplications(prevApps)
      toast.error("Update failed", {
        description: "Could not update candidate status on server.",
      })
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  // Delete Application Handler
  const handleDeleteApplication = async (appId: string) => {
    if (!confirm("Are you sure you want to remove this application record?")) {
      return
    }

    try {
      await deleteApplication(appId)
      setApplications((prev) =>
        prev.filter((a) => (a._id || a.id) !== appId)
      )
      if (selectedApplication && (selectedApplication._id || selectedApplication.id) === appId) {
        setSelectedApplication(null)
      }
      toast.success("Application Removed", {
        description: "Candidate record has been deleted.",
      })
    } catch (err) {
      toast.error("Failed to delete", {
        description: "Could not delete application record.",
      })
    }
  }

  // Filter Logic
  const filteredApplications = React.useMemo(() => {
    return applications.filter((app) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const matchName = (app.applicantName || "").toLowerCase().includes(q)
        const matchEmail = (app.applicantEmail || "").toLowerCase().includes(q)
        const matchTitle = (app.jobTitle || "").toLowerCase().includes(q)
        if (!matchName && !matchEmail && !matchTitle) return false
      }

      // Filter by specific job
      if (selectedJobId !== "All" && app.jobId !== selectedJobId) {
        return false
      }

      // Filter by status
      return matchesStatusFilter(app.status || "", selectedStatus)
    })
  }, [applications, searchQuery, selectedJobId, selectedStatus])

  // Metrics
  const stats = React.useMemo(
    () => computeApplicationStats(applications),
    [applications]
  )
  const totalCount = stats.total
  const underReviewCount = stats.underReview
  const shortlistedCount = stats.shortlisted
  const offeredCount = stats.offered

  return (
    <div className="flex flex-col gap-6 p-6 md:p-8 max-w-7xl">
      {/* 1. Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Candidate Applications
          </h1>
          <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
            Review candidate submissions, manage hiring stages, and track applicant evaluations.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() => window.print()}
            className="h-9 cursor-pointer border-white/10 bg-[#161622] px-3.5 text-xs text-neutral-300 hover:bg-[#20202e] hover:text-white"
          >
            <Download className="size-3.5 mr-1.5" />
            <span>Export List</span>
          </Button>

          <Button
            onClick={() => router.push("/dashboard/recruiter/jobs/new")}
            className="h-9 cursor-pointer bg-[#5c53fe] px-3.5 text-xs font-semibold text-white hover:bg-[#4d44ee]"
          >
            <Plus className="size-4 mr-1.5" />
            <span>Post New Job</span>
          </Button>
        </div>
      </div>

      {/* 2. Bento Stat Cards (4 Cards) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {/* Total Applications */}
        <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-5 shadow-xl">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              Total Received
            </span>
            <Users className="size-4 text-neutral-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            {isLoading ? "—" : totalCount}
          </p>
          <p className="mt-1 text-[11px] text-neutral-400">
            Across {jobs.length} posted job listings
          </p>
        </div>

        {/* Under Review */}
        <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-5 shadow-xl">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              Under Review
            </span>
            <Clock className="size-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-300 sm:text-3xl">
            {isLoading ? "—" : underReviewCount}
          </p>
          <p className="mt-1 text-[11px] text-amber-400/80">
            Awaiting screening & evaluation
          </p>
        </div>

        {/* Shortlisted */}
        <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-5 shadow-xl">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              Shortlisted
            </span>
            <Sparkles className="size-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-300 sm:text-3xl">
            {isLoading ? "—" : shortlistedCount}
          </p>
          <p className="mt-1 text-[11px] text-emerald-400/80">
            Selected for interviews
          </p>
        </div>

        {/* Offered */}
        <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-5 shadow-xl">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              Offers Extended
            </span>
            <CheckCircle2 className="size-4 text-purple-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-purple-300 sm:text-3xl">
            {isLoading ? "—" : offeredCount}
          </p>
          <p className="mt-1 text-[11px] text-purple-400/80">
            Final stage candidates
          </p>
        </div>
      </div>

      {/* 3. Filters & Search Bar */}
      <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-4 shadow-xl">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by candidate name, email, or role..."
              className="w-full rounded-xl border border-white/10 bg-[#07070a] py-2.5 pr-4 pl-10 text-xs text-white placeholder-neutral-500 focus:border-white/30 focus:outline-none"
            />
          </div>

          {/* Job Filter Dropdown */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="cursor-pointer rounded-xl border border-white/10 bg-[#07070a] px-3 py-2 text-xs text-neutral-300 focus:border-white/30 focus:outline-none max-w-[200px] truncate"
            >
              <option value="All">All Job Posts ({jobs.length})</option>
              {jobs.map((job) => {
                const jId = job._id || job.id
                return (
                  <option key={jId} value={jId}>
                    {job.title}
                  </option>
                )
              })}
            </select>

            {/* Status Filter */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="cursor-pointer rounded-xl border border-white/10 bg-[#07070a] px-3 py-2 text-xs text-neutral-300 focus:border-white/30 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              {APPLICATION_STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            {/* Reset */}
            {(searchQuery || selectedJobId !== "All" || selectedStatus !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("")
                  setSelectedJobId("All")
                  setSelectedStatus("All")
                }}
                className="cursor-pointer rounded-xl border border-white/10 bg-[#161622] px-3 py-2 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4. Applications Data Table */}
      <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 shadow-2xl overflow-hidden">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner className="size-7 text-neutral-400" />
          </div>
        ) : jobs.length === 0 ? (
          /* Empty State: No Jobs Created */
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-[#181822] text-neutral-400">
              <Briefcase className="size-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-white">
              No job postings created yet
            </h3>
            <p className="mt-1 max-w-sm text-xs text-neutral-400">
              You haven't posted any jobs yet. Create your first job listing to start receiving candidate applications.
            </p>
            <Button
              size="sm"
              onClick={() => router.push("/dashboard/recruiter/jobs/new")}
              className="mt-5 bg-white text-xs font-semibold text-black hover:bg-neutral-200"
            >
              Post a Job Now
            </Button>
          </div>
        ) : filteredApplications.length === 0 ? (
          /* Empty State: No Applications */
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-[#181822] text-neutral-400">
              <FileText className="size-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-white">
              No candidate applications found
            </h3>
            <p className="mt-1 max-w-sm text-xs text-neutral-400">
              {applications.length === 0
                ? "No seekers have submitted applications for your jobs yet. Share your job postings to attract talent."
                : "No applications match your active filters. Try adjusting your search term."}
            </p>
            {applications.length > 0 && (
              <Button
                size="sm"
                onClick={() => {
                  setSearchQuery("")
                  setSelectedJobId("All")
                  setSelectedStatus("All")
                }}
                className="mt-5 bg-white text-xs font-semibold text-black hover:bg-neutral-200"
              >
                Clear Filters
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-neutral-400 bg-white/[0.01]">
                  <th className="py-3.5 pl-6 font-medium">Candidate</th>
                  <th className="py-3.5 px-4 font-medium">Applied Role</th>
                  <th className="py-3.5 px-4 font-medium">Date Applied</th>
                  <th className="py-3.5 px-4 font-medium">Hiring Stage</th>
                  <th className="py-3.5 pr-6 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredApplications.map((app) => {
                  const appId = app._id || app.id || ""
                  const candidateName = app.applicantName || "Anonymous Candidate"
                  const candidateEmail = app.applicantEmail
                  const appliedRole = app.jobTitle
                  const appliedDate = formatDisplayDate(app.appliedAt)

                  return (
                    <tr
                      key={appId}
                      className="transition-colors hover:bg-white/[0.02]"
                    >
                      {/* Candidate Column */}
                      <td className="py-4 pl-6">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#161622] font-semibold text-white text-xs">
                            {candidateName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-white hover:text-indigo-400 transition-colors cursor-pointer"
                              onClick={() => setSelectedApplication(app)}
                            >
                              {candidateName}
                            </p>
                            <p className="text-[11px] text-neutral-400">
                              {candidateEmail}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Applied Role */}
                      <td className="py-4 px-4">
                        <p className="font-medium text-white max-w-[200px] truncate">
                          {appliedRole}
                        </p>
                        <p className="text-[11px] text-neutral-400">
                          {app.company} {app.category && `• ${app.category}`}
                        </p>
                      </td>

                      {/* Date Applied */}
                      <td className="py-4 px-4 text-neutral-300 font-medium whitespace-nowrap">
                        {appliedDate}
                      </td>

                      {/* Hiring Stage (Interactive Dropdown) */}
                      <td className="py-4 px-4">
                        <select
                          value={app.status || "Applied"}
                          onChange={(e) =>
                            handleStatusChange(appId, e.target.value as ApplicationStatus)
                          }
                          className="cursor-pointer rounded-lg border border-white/10 bg-[#161622] px-2.5 py-1 text-xs text-neutral-200 focus:border-white/30 focus:outline-none"
                        >
                          {APPLICATION_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Actions */}
                      <td className="py-4 pr-6 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedApplication(app)}
                            title="Review Candidate"
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-[#161622] px-3 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:bg-[#20202e] hover:text-white"
                          >
                            <Eye className="size-3.5" />
                            <span>Review</span>
                          </button>

                          <a
                            href={`mailto:${candidateEmail}?subject=Application for ${encodeURIComponent(appliedRole)}`}
                            title="Send Email"
                            className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-[#161622] text-neutral-400 transition-colors hover:border-white/20 hover:text-white"
                          >
                            <Mail className="size-3.5" />
                          </a>

                          <button
                            type="button"
                            onClick={() => handleDeleteApplication(appId)}
                            title="Delete Record"
                            className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-[#161622] text-neutral-400 transition-colors hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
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

      {/* 5. Candidate Evaluation Modal */}
      {selectedApplication && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-xl rounded-2xl border border-white/10 bg-[#0d0d12] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedApplication(null)}
              className="absolute top-5 right-5 cursor-pointer text-neutral-400 hover:text-white"
            >
              <X className="size-4.5" />
            </button>

            {/* Candidate Header */}
            <div className="flex items-start gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#161622] text-base font-bold text-white">
                {(selectedApplication.applicantName || "C").charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">
                  {selectedApplication.applicantName || "Anonymous Candidate"}
                </h3>
                <p className="text-xs text-neutral-400">
                  {selectedApplication.applicantEmail}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-neutral-300">
                    Applied: {selectedApplication.jobTitle}
                  </span>
                  <ApplicationStatusBadge status={selectedApplication.status} />
                </div>
              </div>
            </div>

            {/* Hiring Stage Pipeline */}
            <div className="mt-6 rounded-xl border border-white/5 bg-[#07070a] p-4">
              <p className="text-xs font-semibold text-neutral-300 mb-3">
                Hiring Pipeline Progress
              </p>
              <div className="grid grid-cols-4 gap-2 text-center text-[10px]">
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2 text-emerald-400 font-medium">
                  1. Applied
                </div>
                <div
                  className={`rounded-lg border p-2 font-medium ${
                    selectedApplication.status.toLowerCase().includes("review") ||
                    selectedApplication.status.toLowerCase().includes("shortlist") ||
                    selectedApplication.status.toLowerCase().includes("offer")
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                      : "border-white/5 bg-white/5 text-neutral-500"
                  }`}
                >
                  2. Review
                </div>
                <div
                  className={`rounded-lg border p-2 font-medium ${
                    selectedApplication.status.toLowerCase().includes("shortlist") ||
                    selectedApplication.status.toLowerCase().includes("offer")
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-white/5 bg-white/5 text-neutral-500"
                  }`}
                >
                  3. Shortlist
                </div>
                <div
                  className={`rounded-lg border p-2 font-medium ${
                    selectedApplication.status.toLowerCase().includes("offer")
                      ? "border-purple-500/30 bg-purple-500/10 text-purple-300"
                      : "border-white/5 bg-white/5 text-neutral-500"
                  }`}
                >
                  4. Decision
                </div>
              </div>
            </div>

            {/* Stage Selector */}
            <div className="mt-5 space-y-2">
              <label className="block text-xs font-medium text-neutral-300">
                Update Candidate Stage
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {APPLICATION_STATUS_OPTIONS.map((stage) => {
                  const isCurrent = (selectedApplication.status || "Applied") === stage
                  return (
                    <button
                      key={stage}
                      type="button"
                      disabled={isUpdatingStatus}
                      onClick={() =>
                        handleStatusChange(
                          selectedApplication._id || selectedApplication.id || "",
                          stage
                        )
                      }
                      className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                        isCurrent
                          ? "border-white bg-white text-black font-semibold"
                          : "border-white/10 bg-[#161622] text-neutral-300 hover:bg-[#20202e] hover:text-white"
                      }`}
                    >
                      {stage}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="mt-6 flex items-center justify-between pt-4 border-t border-white/5">
              <a
                href={`mailto:${selectedApplication.applicantEmail}?subject=Regarding your application for ${encodeURIComponent(selectedApplication.jobTitle)}`}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300"
              >
                <Mail className="size-3.5" />
                <span>Contact via Email</span>
              </a>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedApplication(null)}
                className="cursor-pointer border-white/10 bg-[#161622] text-xs text-neutral-300 hover:bg-[#20202e]"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
