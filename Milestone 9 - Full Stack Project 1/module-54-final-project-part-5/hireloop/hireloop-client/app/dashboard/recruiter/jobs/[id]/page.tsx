"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  ExternalLink,
  Globe,
  MapPin,
  Sparkles,
  Trash2,
  Users,
  XCircle,
} from "lucide-react"

import { DeleteJobDialog } from "@/app/components/DeleteJobDialog"
import { JobStatusBadge } from "@/app/components/JobStatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { getApplicationsByJobIds } from "@/lib/api/applications"
import { getJobById, updateJob } from "@/lib/api/jobs"
import { useSession } from "@/lib/auth-client"
import type { JobApplication } from "@/types/application"
import type { JobListing } from "@/types/job"

function formatMultilineList(text?: string): string[] {
  if (!text) return []
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean)
}

export default function RecruiterJobDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const jobId = typeof params?.id === "string" ? params.id : ""

  const [job, setJob] = React.useState<JobListing | null>(null)
  const [applications, setApplications] = React.useState<JobApplication[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isTogglingStatus, setIsTogglingStatus] = React.useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!jobId) return
    let active = true
    setIsLoading(true)
    setErrorMsg(null)

    Promise.all([getJobById(jobId), getApplicationsByJobIds([jobId])])
      .then(([jobData, appsData]) => {
        if (!active) return
        setJob(jobData)
        setApplications(appsData)
      })
      .catch((err) => {
        if (!active) return
        console.error("Failed to load job details:", err)
        setErrorMsg("Could not find this job listing or failed to load data.")
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [jobId])

  const handleToggleStatus = async () => {
    if (!job) return
    const nextStatus = job.status === "Active" ? "Closed" : "Active"
    setIsTogglingStatus(true)
    try {
      await updateJob(jobId, { status: nextStatus })
      setJob({ ...job, status: nextStatus })
      toast.success(`Job ${nextStatus}`, {
        description: `This listing is now ${nextStatus.toLowerCase()}.`,
      })
    } catch (err) {
      console.error("Failed to update status:", err)
      toast.error("Update Failed", {
        description: "Could not change the job status.",
      })
    } finally {
      setIsTogglingStatus(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-8">
        <Spinner className="size-8 text-[#5c53fe]" />
      </div>
    )
  }

  const isUnauthorized =
    job?.postedBy &&
    session?.user?.email &&
    job.postedBy !== session.user.email

  if (errorMsg || !job || isUnauthorized) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-12 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-[#15151c] text-neutral-400">
          <Briefcase className="size-6" />
        </div>
        <h2 className="text-lg font-semibold text-white">
          {isUnauthorized ? "Access Restricted" : "Job Listing Not Found"}
        </h2>
        <p className="max-w-md text-xs text-neutral-400">
          {isUnauthorized
            ? "You can only view and manage job listings created by your recruiter account."
            : errorMsg || "This job post may have been deleted."}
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

  const isJobActive = job.status === "Active"
  const applicantCount = Math.max(applications.length, job.applicantsCount || 0)
  const shortlistedCount = applications.filter((a) =>
    (a.status || "").toLowerCase().includes("shortlist")
  ).length
  const offeredCount = applications.filter(
    (a) =>
      (a.status || "").toLowerCase().includes("offer") ||
      (a.status || "").toLowerCase().includes("accept")
  ).length

  let compText = "Negotiable"
  if (job.minSalary && job.maxSalary) {
    compText = `$${Number(job.minSalary).toLocaleString()} - $${Number(job.maxSalary).toLocaleString()}`
  } else if (job.minSalary) {
    compText = `From $${Number(job.minSalary).toLocaleString()}`
  }

  const responsibilitiesList = formatMultilineList(job.responsibilities)
  const requirementsList = formatMultilineList(job.requirements)
  const benefitsList = formatMultilineList(job.benefits)

  const postedDateText = job.createdAt
    ? new Date(job.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Recently"

  return (
    <div className="flex max-w-7xl flex-col gap-6 p-6 md:p-8">
      {/* Breadcrumb & Back */}
      <div className="flex items-center gap-2 text-xs text-neutral-400">
        <Link
          href="/dashboard/recruiter/jobs"
          className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
        >
          <ArrowLeft className="size-3.5" />
          <span>Manage Jobs</span>
        </Link>
        <span>/</span>
        <span className="truncate text-neutral-200">{job.title}</span>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-6 shadow-xl lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#15151c] text-[#8881ff]">
            <Briefcase className="size-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                {job.title}
              </h1>
              <JobStatusBadge status={job.status} />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-400">
              <span className="font-medium text-neutral-200">{job.company}</span>
              <span className="inline-flex items-center gap-1">
                {job.isRemote ? (
                  <Globe className="size-3.5 text-[#5c53fe]" />
                ) : (
                  <MapPin className="size-3.5" />
                )}
                {job.location}
              </span>
              <span>{job.type}</span>
              <span>{job.category}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/dashboard/recruiter/jobs/${jobId}/applications`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#5c53fe] px-4 text-xs font-semibold text-white transition hover:bg-[#4d44ee]"
          >
            <Users className="size-3.5" />
            <span>View Applications ({applicantCount})</span>
          </Link>

          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/dashboard/recruiter/jobs/edit/${jobId}`)}
            className="h-9 border-white/10 bg-[#16161f] px-3.5 text-xs text-white hover:bg-white/10"
          >
            <Edit3 className="mr-1.5 size-3.5" />
            Edit
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={isTogglingStatus}
            onClick={handleToggleStatus}
            className="h-9 border-white/10 bg-[#16161f] px-3.5 text-xs text-white hover:bg-white/10"
          >
            {isJobActive ? (
              <>
                <XCircle className="mr-1.5 size-3.5 text-amber-400" />
                Close
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-1.5 size-3.5 text-emerald-400" />
                Reopen
              </>
            )}
          </Button>

          <Link
            href={`/browse-jobs/${jobId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#16161f] px-3 text-xs font-medium text-neutral-300 transition hover:bg-white/10 hover:text-white"
            title="View public job listing"
          >
            <ExternalLink className="size-3.5" />
          </Link>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsDeleteOpen(true)}
            className="h-9 border-rose-500/20 bg-rose-500/10 px-3 text-xs text-rose-400 hover:bg-rose-500/20"
            title="Delete job"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* 4 Bento Stat Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-5 shadow-xl">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              Applicants
            </span>
            <Users className="size-4 text-[#8881ff]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            {applicantCount}
          </p>
          <p className="mt-1 text-[11px] text-neutral-400">
            Total candidates applied
          </p>
        </div>

        <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-5 shadow-xl">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              Shortlisted
            </span>
            <Sparkles className="size-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-300 sm:text-3xl">
            {shortlistedCount}
          </p>
          <p className="mt-1 text-[11px] text-emerald-400/80">
            {offeredCount} offered so far
          </p>
        </div>

        <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-5 shadow-xl">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              Compensation
            </span>
            <DollarSign className="size-4 text-neutral-400" />
          </div>
          <p className="mt-2 text-lg font-bold text-white sm:text-xl">
            {compText}
          </p>
          <p className="mt-1 text-[11px] text-neutral-400">
            {job.salaryPeriod || "per year"}
          </p>
        </div>

        <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-5 shadow-xl">
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-xs font-medium uppercase tracking-wider">
              Deadline
            </span>
            <Calendar className="size-4 text-amber-400" />
          </div>
          <p className="mt-2 text-lg font-bold text-white sm:text-xl">
            {job.deadline || "Open"}
          </p>
          <p className="mt-1 text-[11px] text-neutral-400">
            Posted {postedDateText}
          </p>
        </div>
      </div>

      {/* Main Content 2-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 cols: Job Description, Responsibilities, Requirements, Benefits */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {job.description && (
            <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-6 shadow-xl">
              <h2 className="text-base font-semibold text-white">
                Job Description
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-neutral-300">
                {job.description}
              </p>
            </div>
          )}

          <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-6 shadow-xl">
            <h2 className="text-base font-semibold text-white">
              Responsibilities
            </h2>
            {responsibilitiesList.length > 0 ? (
              <ul className="mt-3 space-y-2.5 text-sm text-neutral-300">
                {responsibilitiesList.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#5c53fe]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-neutral-500">
                No responsibilities specified.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-6 shadow-xl">
            <h2 className="text-base font-semibold text-white">Requirements</h2>
            {requirementsList.length > 0 ? (
              <ul className="mt-3 space-y-2.5 text-sm text-neutral-300">
                {requirementsList.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-neutral-500">
                No requirements specified.
              </p>
            )}
          </div>

          {benefitsList.length > 0 && (
            <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-6 shadow-xl">
              <h2 className="text-base font-semibold text-white">
                Benefits & Perks
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {benefitsList.map((benefit, idx) => (
                  <Badge
                    key={idx}
                    variant="outline"
                    className="border-white/10 bg-[#15151c] px-3 py-1 text-xs font-normal text-neutral-200"
                  >
                    {benefit}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right 4 cols: Recent Applicants Preview & Listing Info */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                Recent Applicants
              </h2>
              <Link
                href={`/dashboard/recruiter/jobs/${jobId}/applications`}
                className="text-xs font-medium text-[#8881ff] hover:underline"
              >
                View All
              </Link>
            </div>

            {applications.length === 0 ? (
              <div className="mt-4 rounded-xl border border-white/5 bg-[#15151c] p-5 text-center">
                <Clock className="mx-auto size-5 text-neutral-500" />
                <p className="mt-2 text-xs text-neutral-400">
                  No candidates have applied to this job yet.
                </p>
              </div>
            ) : (
              <div className="mt-4 flex flex-col gap-3">
                {applications.slice(0, 4).map((app) => {
                  const appId = app._id || app.id || app.applicantEmail
                  return (
                    <div
                      key={appId}
                      className="flex items-center justify-between rounded-xl border border-white/5 bg-[#15151c] p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-white">
                          {app.applicantName || "Candidate"}
                        </p>
                        <p className="truncate text-[11px] text-neutral-400">
                          {app.applicantEmail}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className="ml-2 shrink-0 border-white/10 text-[10px] text-neutral-300"
                      >
                        {app.status || "Applied"}
                      </Badge>
                    </div>
                  )
                })}
                <Link
                  href={`/dashboard/recruiter/jobs/${jobId}/applications`}
                  className="mt-1 inline-flex w-full items-center justify-center rounded-lg border border-white/10 bg-[#16161f] py-2 text-xs font-medium text-white transition hover:bg-white/10"
                >
                  Manage All {applications.length} Applications
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Job Dialog */}
      <DeleteJobDialog
        job={job}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onDeleted={() => {
          router.push("/dashboard/recruiter/jobs")
        }}
      />
    </div>
  )
}
