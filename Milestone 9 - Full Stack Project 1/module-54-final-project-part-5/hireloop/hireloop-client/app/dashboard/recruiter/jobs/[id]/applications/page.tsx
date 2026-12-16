"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Eye,
  FileText,
  Mail,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react"

import { ApplicationStatusBadge } from "@/app/components/ApplicationStatusBadge"
import { JobStatusBadge } from "@/app/components/JobStatusBadge"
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
  getApplicationsByJobId,
  updateApplicationStatus,
} from "@/lib/api/applications"
import { getJobById } from "@/lib/api/jobs"
import { useSession } from "@/lib/auth-client"
import type { ApplicationStatus, JobApplication } from "@/types/application"
import type { JobListing } from "@/types/job"

interface StatCardProps {
  label: string
  value: number
  subtitle: string
  icon: React.ReactNode
  valueClass?: string
  subtitleClass?: string
}

function StatCard({
  label,
  value,
  subtitle,
  icon,
  valueClass = "text-white",
  subtitleClass = "text-neutral-400",
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-5 shadow-xl">
      <div className="flex items-center justify-between text-neutral-400">
        <span className="text-xs font-medium uppercase tracking-wider">
          {label}
        </span>
        {icon}
      </div>
      <p className={`mt-2 text-2xl font-bold sm:text-3xl ${valueClass}`}>
        {value}
      </p>
      <p className={`mt-1 text-[11px] ${subtitleClass}`}>{subtitle}</p>
    </div>
  )
}

interface CandidateReviewModalProps {
  application: JobApplication
  jobTitle: string
  isUpdating: boolean
  onClose: () => void
  onStatusChange: (appId: string, status: ApplicationStatus) => void
}

function CandidateReviewModal({
  application,
  jobTitle,
  isUpdating,
  onClose,
  onStatusChange,
}: CandidateReviewModalProps) {
  const appId = application._id || application.id || ""
  const hasStageMoved =
    Boolean(application.status) && application.status !== "Applied"

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-[#0d0d12] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 rounded-lg p-1.5 text-neutral-400 hover:bg-white/5 hover:text-white"
        >
          <X className="size-4" />
        </button>

        {/* Candidate Header */}
        <div className="flex items-center gap-3.5">
          <div className="flex size-12 items-center justify-center rounded-full border border-[#5c53fe]/30 bg-[#5c53fe]/15 text-base font-bold text-[#8881ff]">
            {getApplicantInitial(application.applicantName)}
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">
              {application.applicantName || "Candidate"}
            </h3>
            <p className="text-xs text-neutral-400">
              {application.applicantEmail}
            </p>
          </div>
        </div>

        {/* Summary Grid */}
        <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-white/5 bg-[#15151c] p-4 text-xs">
          <div>
            <span className="text-neutral-500">Applied Role</span>
            <p className="mt-0.5 font-medium text-white">{jobTitle}</p>
          </div>
          <div>
            <span className="text-neutral-500">Submitted On</span>
            <p className="mt-0.5 font-medium text-white">
              {formatDisplayDate(application.appliedAt)}
            </p>
          </div>
          <div>
            <span className="text-neutral-500">Current Status</span>
            <div className="mt-1">
              <ApplicationStatusBadge status={application.status} />
            </div>
          </div>
          <div>
            <span className="text-neutral-500">Last Updated</span>
            <p className="mt-0.5 font-medium text-white">
              {formatDisplayDate(application.updatedAt || application.appliedAt)}
            </p>
          </div>
        </div>

        {/* Application History Timeline */}
        <div className="mt-4 rounded-xl border border-white/5 bg-[#15151c] p-4">
          <p className="text-xs font-medium text-neutral-300">
            Application History
          </p>
          <div className="mt-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between text-neutral-300">
              <span className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-indigo-400" />
                Application Submitted
              </span>
              <span className="text-neutral-500">
                {formatDisplayDate(application.appliedAt)}
              </span>
            </div>
            {hasStageMoved && (
              <div className="flex items-center justify-between text-neutral-300">
                <span className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-[#5c53fe]" />
                  Moved to {application.status}
                </span>
                <span className="text-neutral-500">
                  {formatDisplayDate(
                    application.updatedAt || application.appliedAt
                  )}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Hiring Stage Selector */}
        <div className="mt-5">
          <label className="text-xs font-medium text-neutral-300">
            Update Hiring Stage
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {APPLICATION_STATUS_OPTIONS.map((stage) => {
              const isCurrent = application.status === stage
              return (
                <button
                  key={stage}
                  type="button"
                  disabled={isUpdating}
                  onClick={() => onStatusChange(appId, stage)}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    isCurrent
                      ? "border-[#5c53fe] bg-[#5c53fe]/20 text-white"
                      : "border-white/10 bg-[#15151c] text-neutral-400 hover:border-white/20 hover:text-white"
                  }`}
                >
                  {stage}
                </button>
              )
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-white/5 pt-4">
          <a
            href={`mailto:${application.applicantEmail}?subject=${encodeURIComponent(
              `Interview / Application Update: ${jobTitle}`
            )}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#5c53fe] px-4 text-xs font-semibold text-white transition hover:bg-[#4d44ee]"
          >
            <Mail className="size-3.5" />
            Email Candidate
          </a>
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="h-9 border-white/10 bg-transparent text-xs text-white hover:bg-white/5"
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function JobApplicationsPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const jobId = typeof params?.id === "string" ? params.id : ""

  const [job, setJob] = React.useState<JobListing | null>(null)
  const [applications, setApplications] = React.useState<JobApplication[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  const [searchQuery, setSearchQuery] = React.useState("")
  const [selectedStatus, setSelectedStatus] = React.useState("All")

  const [selectedApplication, setSelectedApplication] =
    React.useState<JobApplication | null>(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = React.useState(false)

  // Load the selected job and only the applications belonging to this job
  React.useEffect(() => {
    if (!jobId) return
    let isMounted = true

    async function loadJobAndApplications() {
      setIsLoading(true)
      setErrorMsg(null)
      try {
        const [jobData, appsData] = await Promise.all([
          getJobById(jobId),
          getApplicationsByJobId(jobId),
        ])
        if (!isMounted) return
        setJob(jobData)
        setApplications(appsData)
      } catch (err) {
        if (!isMounted) return
        console.error("Failed to load job applications:", err)
        setErrorMsg("Failed to load applications for this job.")
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadJobAndApplications()
    return () => {
      isMounted = false
    }
  }, [jobId])

  const handleStatusChange = async (
    appId: string,
    nextStatus: ApplicationStatus
  ) => {
    if (!appId) return
    setIsUpdatingStatus(true)

    const prevApps = applications
    const prevSelected = selectedApplication
    const updatedAt = new Date().toISOString()

    // Optimistic update for both the table and open modal
    setApplications((prev) =>
      prev.map((app) =>
        (app._id || app.id) === appId
          ? { ...app, status: nextStatus, updatedAt }
          : app
      )
    )
    if (
      selectedApplication &&
      (selectedApplication._id || selectedApplication.id) === appId
    ) {
      setSelectedApplication({
        ...selectedApplication,
        status: nextStatus,
        updatedAt,
      })
    }

    try {
      await updateApplicationStatus(appId, nextStatus)
      toast.success("Status Updated", {
        description: `Candidate marked as "${nextStatus}".`,
      })
    } catch (err) {
      console.error("Failed to update status:", err)
      setApplications(prevApps)
      setSelectedApplication(prevSelected)
      toast.error("Update failed", {
        description: "Could not update candidate status on server.",
      })
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const handleDeleteApplication = async (appId: string) => {
    if (!appId) return
    if (!confirm("Are you sure you want to remove this application record?")) {
      return
    }

    try {
      await deleteApplication(appId)
      setApplications((prev) => prev.filter((a) => (a._id || a.id) !== appId))
      if (
        selectedApplication &&
        (selectedApplication._id || selectedApplication.id) === appId
      ) {
        setSelectedApplication(null)
      }
      toast.success("Application Removed", {
        description: "Candidate record has been deleted.",
      })
    } catch (err) {
      console.error("Failed to delete application:", err)
      toast.error("Failed to delete", {
        description: "Could not delete application record.",
      })
    }
  }

  const handleResetFilters = () => {
    setSearchQuery("")
    setSelectedStatus("All")
  }

  const filteredApplications = React.useMemo(() => {
    const query = searchQuery.toLowerCase().trim()
    return applications.filter((app) => {
      if (query) {
        const nameMatch = (app.applicantName || "").toLowerCase().includes(query)
        const emailMatch = (app.applicantEmail || "")
          .toLowerCase()
          .includes(query)
        if (!nameMatch && !emailMatch) return false
      }
      return matchesStatusFilter(app.status || "", selectedStatus)
    })
  }, [applications, searchQuery, selectedStatus])

  const stats = React.useMemo(
    () => computeApplicationStats(applications),
    [applications]
  )

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-8">
        <Spinner className="size-8 text-[#5c53fe]" />
      </div>
    )
  }

  const isUnauthorized = Boolean(
    job?.postedBy &&
      session?.user?.email &&
      job.postedBy !== session.user.email
  )

  if (errorMsg || !job || isUnauthorized) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-12 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-[#15151c] text-neutral-400">
          <Briefcase className="size-6" />
        </div>
        <h2 className="text-lg font-semibold text-white">
          {isUnauthorized ? "Access Restricted" : "Job Not Found"}
        </h2>
        <p className="max-w-md text-xs text-neutral-400">
          {isUnauthorized
            ? "You can only view applications for job postings created by your account."
            : errorMsg || "Could not find this job listing."}
        </p>
        <Button
          variant="outline"
          onClick={() => router.push("/dashboard/recruiter/jobs")}
          className="mt-2 border-white/10 bg-[#16161f] text-xs text-white hover:bg-white/10"
        >
          <ArrowLeft className="mr-1.5 size-3.5" />
          Back to Manage Jobs
        </Button>
      </div>
    )
  }

  const hasActiveFilters = Boolean(searchQuery || selectedStatus !== "All")

  return (
    <div className="flex max-w-7xl flex-col gap-6 p-6 md:p-8">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
        <Link
          href="/dashboard/recruiter/jobs"
          className="transition-colors hover:text-white"
        >
          Manage Jobs
        </Link>
        <span>/</span>
        <Link
          href={`/dashboard/recruiter/jobs/${jobId}`}
          className="max-w-[200px] truncate transition-colors hover:text-white"
        >
          {job.title}
        </Link>
        <span>/</span>
        <span className="text-neutral-200">Applications</span>
      </nav>

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {job.title} — Applicants
            </h1>
            <JobStatusBadge status={job.status} />
          </div>
          <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
            {job.company} • {job.location} • Review and manage candidates who
            applied for this role.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() => router.push(`/dashboard/recruiter/jobs/${jobId}`)}
            className="h-9 border-white/10 bg-[#161622] px-3.5 text-xs text-neutral-300 hover:bg-[#20202e] hover:text-white"
          >
            <ArrowLeft className="mr-1.5 size-3.5" />
            Job Details
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              router.push(`/dashboard/recruiter/jobs/edit/${jobId}`)
            }
            className="h-9 border-white/10 bg-[#161622] px-3.5 text-xs text-neutral-300 hover:bg-[#20202e] hover:text-white"
          >
            <Edit3 className="mr-1.5 size-3.5" />
            Edit Job
          </Button>
          <Button
            variant="outline"
            onClick={() => window.print()}
            className="h-9 border-white/10 bg-[#161622] px-3.5 text-xs text-neutral-300 hover:bg-[#20202e] hover:text-white"
          >
            <Download className="mr-1.5 size-3.5" />
            Export
          </Button>
        </div>
      </div>

      {/* Metrics Summary */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total Applicants"
          value={stats.total}
          subtitle="For this job posting"
          icon={<Users className="size-4 text-neutral-500" />}
        />
        <StatCard
          label="Under Review"
          value={stats.underReview}
          subtitle="Awaiting screening"
          icon={<Clock className="size-4 text-amber-400" />}
          valueClass="text-amber-300"
          subtitleClass="text-amber-400/80"
        />
        <StatCard
          label="Shortlisted"
          value={stats.shortlisted}
          subtitle="Selected for interview"
          icon={<Sparkles className="size-4 text-emerald-400" />}
          valueClass="text-emerald-300"
          subtitleClass="text-emerald-400/80"
        />
        <StatCard
          label="Offers Extended"
          value={stats.offered}
          subtitle="Final stage candidates"
          icon={<CheckCircle2 className="size-4 text-purple-400" />}
          valueClass="text-purple-300"
          subtitleClass="text-purple-400/80"
        />
      </div>

      {/* Search & Status Filters */}
      <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-4 shadow-xl">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate by name or email..."
              className="w-full rounded-xl border border-white/10 bg-[#07070a] py-2.5 pr-4 pl-10 text-xs text-white placeholder-neutral-500 focus:border-white/30 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="cursor-pointer rounded-xl border border-white/10 bg-[#07070a] px-3 py-2 text-xs text-neutral-300 focus:border-white/30 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              {APPLICATION_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="cursor-pointer rounded-xl border border-white/10 bg-[#161622] px-3 py-2 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Applicants Table */}
      <div className="overflow-hidden rounded-2xl border border-white/5 bg-[#0d0d12]/95 shadow-2xl">
        {filteredApplications.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-[#181822] text-neutral-400">
              <FileText className="size-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-white">
              No candidate applications found
            </h3>
            <p className="mt-1 max-w-sm text-xs text-neutral-400">
              {applications.length === 0
                ? "No candidates have applied to this job listing yet."
                : "No applications match your current search or status filter."}
            </p>
            {hasActiveFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="mt-5 border-white/10 text-xs text-neutral-300 hover:text-white"
              >
                Clear Filters
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  <th className="py-4 px-5">Candidate</th>
                  <th className="py-4 px-4">Applied Date</th>
                  <th className="py-4 px-4">Stage / Status</th>
                  <th className="py-4 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredApplications.map((app) => {
                  const appId = app._id || app.id || ""
                  return (
                    <tr
                      key={appId}
                      className="transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[#5c53fe]/30 bg-[#5c53fe]/15 text-xs font-bold text-[#8881ff]">
                            {getApplicantInitial(app.applicantName)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-white">
                              {app.applicantName || "Unknown Candidate"}
                            </p>
                            <p className="text-xs text-neutral-400">
                              {app.applicantEmail}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 text-xs text-neutral-300">
                        {formatDisplayDate(app.appliedAt)}
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2.5">
                          <ApplicationStatusBadge status={app.status} />
                          <select
                            value={app.status || "Applied"}
                            disabled={isUpdatingStatus}
                            onChange={(e) =>
                              handleStatusChange(
                                appId,
                                e.target.value as ApplicationStatus
                              )
                            }
                            className="cursor-pointer rounded-lg border border-white/10 bg-[#15151c] px-2 py-1 text-[11px] text-neutral-300 focus:border-[#5c53fe] focus:outline-none"
                          >
                            {APPLICATION_STATUS_OPTIONS.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedApplication(app)}
                            className="h-8 px-2.5 text-xs text-neutral-300 hover:bg-white/10 hover:text-white"
                            title="Review Candidate"
                          >
                            <Eye className="mr-1 size-3.5" />
                            Review
                          </Button>

                          <a
                            href={`mailto:${app.applicantEmail}?subject=${encodeURIComponent(
                              `Regarding your application for ${job.title}`
                            )}`}
                            className="inline-flex h-8 items-center justify-center rounded-md px-2 text-xs text-neutral-400 transition hover:bg-white/10 hover:text-white"
                            title="Email Candidate"
                          >
                            <Mail className="size-3.5" />
                          </a>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteApplication(appId)}
                            className="h-8 px-2 text-xs text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
                            title="Delete Application"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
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

      {/* Candidate Review Modal */}
      {selectedApplication && (
        <CandidateReviewModal
          application={selectedApplication}
          jobTitle={job.title}
          isUpdating={isUpdatingStatus}
          onClose={() => setSelectedApplication(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  )
}
