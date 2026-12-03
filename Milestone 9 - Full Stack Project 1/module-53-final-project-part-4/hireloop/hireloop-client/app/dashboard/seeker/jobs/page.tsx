"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Banknote,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Filter,
  Globe,
  MapPin,
  Search,
  Sparkles,
  Zap,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { applyForJob, getUserApplications } from "@/lib/api/applications"
import { getJobs } from "@/lib/api/jobs"
import { getUserPremiumById } from "@/lib/api/users"
import { useSession } from "@/lib/auth-client"
import type { JobCategory, JobListing, JobType } from "@/types/job"
import { JOB_CATEGORIES, JOB_TYPES } from "@/types/job"

/**
 * Company Brand SVG Logo
 */
function CompanyBrandLogo({
  company,
  title,
}: {
  company?: string
  title?: string
}) {
  const comp = (company || "").toLowerCase()
  const tit = (title || "").toLowerCase()

  if (comp.includes("vercel") || tit.includes("frontend")) {
    return (
      <svg
        className="size-5 text-white"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 2L2 22h20L12 2z" />
      </svg>
    )
  }

  if (comp.includes("meta") || tit.includes("full stack")) {
    return (
      <svg
        className="size-5 text-white"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M7 16c-2.76 0-5-2.24-5-5s2.24-5 5-5c1.81 0 3.39.97 4.25 2.42C12.11 6.97 13.69 6 15.5 6c2.76 0 5 2.24 5 5s-2.24 5-5 5c-1.81 0-3.39-.97-4.25-2.42C10.39 15.03 8.81 16 7 16z" />
      </svg>
    )
  }

  if (comp.includes("spotify") || tit.includes("mobile")) {
    return (
      <svg
        className="size-5 text-emerald-400"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M8 10.5c3.5-1 6.5-.5 9 .5M7.5 13.5c4-1 6.5-.5 9 .5M8.5 16.5c3-.75 5-.25 7 .5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    )
  }

  return (
    <svg
      className="size-5 text-indigo-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  )
}

export default function SeekerJobsPage() {
  const router = useRouter()
  const { data: session } = useSession()

  // State
  const [jobs, setJobs] = React.useState<JobListing[]>([])
  const [appliedJobIds, setAppliedJobIds] = React.useState<Set<string>>(new Set())
  const [bookmarkedIds, setBookmarkedIds] = React.useState<Set<string>>(new Set())
  const [appliedCount, setAppliedCount] = React.useState(0)
  const [isPremium, setIsPremium] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(true)
  const [applyingJobId, setApplyingJobId] = React.useState<string | null>(null)

  // Filters State
  const [searchQuery, setSearchQuery] = React.useState("")
  const [selectedCategory, setSelectedCategory] = React.useState<string>("All")
  const [selectedType, setSelectedType] = React.useState<string>("All")
  const [selectedWorkMode, setSelectedWorkMode] = React.useState<string>("All")
  const [sortBy, setSortBy] = React.useState<string>("newest")

  // Pagination
  const [currentPage, setCurrentPage] = React.useState(1)
  const ITEMS_PER_PAGE = 6

  // 1. Check user premium status
  React.useEffect(() => {
    if (!session?.user?.id) return
    getUserPremiumById(session.user.id)
      .then((data) => {
        setIsPremium(Boolean(data?.premium || data?.isPremium || data?.result?.premium))
      })
      .catch(() => {
        const u = session.user as { premium?: boolean; isPremium?: boolean }
        setIsPremium(Boolean(u?.premium || u?.isPremium))
      })
  }, [session?.user?.id])

  // 2. Fetch jobs and user applications from database
  React.useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      try {
        const [jobsData, userApps] = await Promise.all([
          getJobs(),
          session?.user?.email ? getUserApplications(session.user.email) : Promise.resolve([]),
        ])

        const activeJobs = jobsData.filter((j) => j.status === "Active")
        setJobs(activeJobs)

        if (Array.isArray(userApps)) {
          setAppliedCount(userApps.length)
          const ids = new Set<string>()
          for (const app of userApps) {
            if (app.jobId) ids.add(app.jobId)
          }
          setAppliedJobIds(ids)
        }
      } catch (err) {
        console.error("Failed to fetch jobs or applications:", err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [session?.user?.email])

  // 3. Load saved bookmarks from localStorage
  React.useEffect(() => {
    try {
      const stored = localStorage.getItem("hireloop_saved_jobs")
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setBookmarkedIds(new Set(parsed))
        }
      }
    } catch {}
  }, [])

  // Toggle Bookmark
  const toggleBookmark = (jobId: string, title?: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev)
      let isSaved = false
      if (next.has(jobId)) {
        next.delete(jobId)
        toast.info("Removed from Saved Jobs", {
          description: `"${title || "Job"}" was removed from your bookmarks.`,
        })
      } else {
        next.add(jobId)
        isSaved = true
        toast.success("Job Saved", {
          description: `"${title || "Job"}" has been bookmarked.`,
        })
      }

      try {
        localStorage.setItem("hireloop_saved_jobs", JSON.stringify(Array.from(next)))
        const metaStored = localStorage.getItem("hireloop_saved_jobs_meta")
        const currentMeta = metaStored ? JSON.parse(metaStored) : {}
        if (isSaved) {
          currentMeta[jobId] = { savedAt: new Date().toISOString() }
        } else {
          delete currentMeta[jobId]
        }
        localStorage.setItem("hireloop_saved_jobs_meta", JSON.stringify(currentMeta))
      } catch {}

      return next
    })
  }

  // Handle direct apply from card
  const handleApply = async (job: JobListing) => {
    const targetId = job._id || job.id
    if (!targetId || !session?.user) {
      router.push(`/browse-jobs/${targetId || ""}`)
      return
    }

    // Check Seeker application limit (Free plan: 3 max)
    if (!isPremium && appliedCount >= 3) {
      toast.warning("Free Plan Limit Reached (3/3)", {
        description:
          "You have reached the limit of 3 free job applications. Upgrade to Hireloop Pro to apply for unlimited jobs.",
      })
      router.push("/payment")
      return
    }

    setApplyingJobId(targetId)
    try {
      await applyForJob({
        jobId: targetId,
        jobTitle: job.title,
        company: job.company,
        category: job.category,
        type: job.type,
        location: job.location,
        applicantEmail: session.user.email,
        applicantName: session.user.name || "Anonymous Applicant",
        applicantId: session.user.id,
        applicantRole: "seeker",
      })

      setAppliedJobIds((prev) => new Set([...prev, targetId]))
      setAppliedCount((prev) => prev + 1)

      toast.success("Application Submitted Successfully!", {
        description: `Your application has been sent to ${job.company}.`,
      })
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err)
      if (
        errorMsg.toLowerCase().includes("already applied") ||
        (err as { status?: number })?.status === 409
      ) {
        setAppliedJobIds((prev) => new Set([...prev, targetId]))
        toast.info("Already Applied", {
          description: "You have already submitted an application for this role.",
        })
      } else {
        toast.error("Application Failed", {
          description: errorMsg || "Could not submit application.",
        })
      }
    } finally {
      setApplyingJobId(null)
    }
  }

  // Format salary ($140k - $180k)
  const formatSalary = (min?: number | string, max?: number | string, period?: string) => {
    if (!min && !max) return "$140k - $180k"
    const toK = (val: number | string) => {
      const num = Number(val)
      if (isNaN(num)) return String(val)
      if (num >= 1000) return `$${Math.round(num / 1000)}k`
      return `$${num.toLocaleString()}`
    }
    const periodStr =
      period && period !== "per year" ? ` / ${period.replace("per ", "")}` : " / yr"

    if (min && max) return `${toK(min)} - ${toK(max)}${periodStr}`
    if (min) return `From ${toK(min)}${periodStr}`
    if (max) return `Up to ${toK(max)}${periodStr}`
    return "$140k - $180k"
  }

  // Filter & Search Logic
  const filteredJobs = React.useMemo(() => {
    return jobs.filter((job) => {
      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim()
        const matchesTitle = job.title.toLowerCase().includes(query)
        const matchesCompany = job.company.toLowerCase().includes(query)
        const matchesCategory = (job.category || "").toLowerCase().includes(query)
        const matchesLocation = (job.location || "").toLowerCase().includes(query)
        if (!matchesTitle && !matchesCompany && !matchesCategory && !matchesLocation) {
          return false
        }
      }

      // Category filter
      if (selectedCategory !== "All" && job.category !== selectedCategory) {
        return false
      }

      // Job Type filter
      if (
        selectedType !== "All" &&
        job.type?.toLowerCase() !== selectedType.toLowerCase()
      ) {
        return false
      }

      // Work Mode filter
      if (selectedWorkMode === "Remote" && !job.isRemote) {
        return false
      }
      if (selectedWorkMode === "On-site" && job.isRemote) {
        return false
      }

      return true
    }).sort((a, b) => {
      if (sortBy === "highest_salary") {
        const aSal = Number(a.maxSalary || a.minSalary || 0)
        const bSal = Number(b.maxSalary || b.minSalary || 0)
        return bSal - aSal
      }
      // Default: newest
      const aDate = new Date(a.createdAt || 0).getTime()
      const bDate = new Date(b.createdAt || 0).getTime()
      return bDate - aDate
    })
  }, [jobs, searchQuery, selectedCategory, selectedType, selectedWorkMode, sortBy])

  // Pagination slice
  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / ITEMS_PER_PAGE))
  const paginatedJobs = filteredJobs.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  return (
    <div className="flex flex-col gap-6 p-6 md:p-8 max-w-7xl">
      {/* 1. Header & Summary Stats */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Explore Jobs
          </h1>
          <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
            Discover curated open roles matching your skills and experience.
          </p>
        </div>

        {/* Plan & Application Quota Badge */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0d0d12] px-3.5 py-2 text-xs">
            <span className="text-neutral-400">Applications:</span>
            <span className="font-semibold text-white">
              {isPremium ? (
                <span className="text-emerald-400">Unlimited (Pro)</span>
              ) : (
                <span>{appliedCount} / 3 Free</span>
              )}
            </span>
          </div>

          {!isPremium && (
            <Button
              size="sm"
              onClick={() => router.push("/payment")}
              className="h-8.5 cursor-pointer bg-gradient-to-r from-[#5c53fe] to-[#463bf6] px-3.5 text-xs font-semibold text-white shadow-md hover:opacity-90"
            >
              <Zap className="size-3.5 mr-1" />
              <span>Upgrade to Pro</span>
            </Button>
          )}
        </div>
      </div>

      {/* 2. Quick Search & Filter Controls */}
      <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-4 md:p-5 shadow-2xl">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              placeholder="Search by job title, company, or keywords..."
              className="w-full rounded-xl border border-white/10 bg-[#07070a] py-2.5 pr-4 pl-10 text-xs text-white placeholder-neutral-500 focus:border-white/30 focus:outline-none"
            />
          </div>

          {/* Filters Row */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Job Type Dropdown */}
            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value)
                setCurrentPage(1)
              }}
              className="cursor-pointer rounded-xl border border-white/10 bg-[#07070a] px-3 py-2 text-xs text-neutral-300 focus:border-white/30 focus:outline-none"
            >
              <option value="All">All Job Types</option>
              {JOB_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            {/* Work Mode Dropdown */}
            <select
              value={selectedWorkMode}
              onChange={(e) => {
                setSelectedWorkMode(e.target.value)
                setCurrentPage(1)
              }}
              className="cursor-pointer rounded-xl border border-white/10 bg-[#07070a] px-3 py-2 text-xs text-neutral-300 focus:border-white/30 focus:outline-none"
            >
              <option value="All">All Work Modes</option>
              <option value="Remote">Remote Only</option>
              <option value="On-site">On-site Only</option>
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="cursor-pointer rounded-xl border border-white/10 bg-[#07070a] px-3 py-2 text-xs text-neutral-300 focus:border-white/30 focus:outline-none"
            >
              <option value="newest">Sort: Newest</option>
              <option value="highest_salary">Sort: Highest Salary</option>
            </select>

            {/* Clear Filters Button if any active */}
            {(searchQuery ||
              selectedCategory !== "All" ||
              selectedType !== "All" ||
              selectedWorkMode !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("")
                  setSelectedCategory("All")
                  setSelectedType("All")
                  setSelectedWorkMode("All")
                  setCurrentPage(1)
                }}
                className="cursor-pointer rounded-xl border border-white/10 bg-[#161622] px-3 py-2 text-xs text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-white"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Category Pills Slider */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("All")
              setCurrentPage(1)
            }}
            className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedCategory === "All"
                ? "bg-white text-black shadow-sm font-semibold"
                : "border border-white/10 bg-[#07070a] text-neutral-300 hover:bg-[#14141c]"
            }`}
          >
            All Categories ({jobs.length})
          </button>

          {JOB_CATEGORIES.map((cat) => {
            const count = jobs.filter((j) => j.category === cat).length
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat)
                  setCurrentPage(1)
                }}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === cat
                    ? "bg-white text-black shadow-sm font-semibold"
                    : "border border-white/10 bg-[#07070a] text-neutral-300 hover:bg-[#14141c]"
                }`}
              >
                {cat} {count > 0 && `(${count})`}
              </button>
            )
          })}
        </div>
      </div>

      {/* 3. Job Listings Grid */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner className="size-7 text-neutral-400" />
        </div>
      ) : filteredJobs.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#0d0d12]/60 p-12 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-[#181822] text-neutral-400">
            <Briefcase className="size-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-white">
            No active jobs found
          </h3>
          <p className="mt-1 max-w-sm text-xs text-neutral-400">
            We couldn't find any positions matching your selected filters. Try
            adjusting your keyword search or category.
          </p>
          <Button
            size="sm"
            onClick={() => {
              setSearchQuery("")
              setSelectedCategory("All")
              setSelectedType("All")
              setSelectedWorkMode("All")
            }}
            className="mt-5 bg-white text-xs font-semibold text-black hover:bg-neutral-200"
          >
            Clear Filters
          </Button>
        </div>
      ) : (
        /* Jobs List */
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between text-xs text-neutral-400 px-1">
            <span>
              Showing <span className="font-semibold text-white">{filteredJobs.length}</span>{" "}
              available jobs
            </span>
            <span>
              Page {currentPage} of {totalPages}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {paginatedJobs.map((job) => {
              const jobId = job._id || job.id || ""
              const isApplied = appliedJobIds.has(jobId)
              const isBookmarked = bookmarkedIds.has(jobId)
              const isApplyingThis = applyingJobId === jobId
              const salaryText = formatSalary(
                job.minSalary,
                job.maxSalary,
                job.salaryPeriod
              )

              return (
                <div
                  key={jobId}
                  className="group relative flex flex-col justify-between rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-5 transition-all duration-200 hover:border-white/15 hover:shadow-2xl sm:flex-row sm:items-center"
                >
                  {/* Left Column: Company Logo & Details */}
                  <div className="flex items-start gap-4">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#161622] shadow-sm">
                      <CompanyBrandLogo company={job.company} title={job.title} />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/browse-jobs/${jobId}`}
                          className="text-sm font-semibold text-white transition-colors hover:text-indigo-400 sm:text-base"
                        >
                          {job.title}
                        </Link>
                        {job.category && (
                          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-neutral-300">
                            {job.category}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400">
                        <span className="font-medium text-neutral-300">
                          {job.company}
                        </span>
                        <span>•</span>
                        <div className="flex items-center gap-1">
                          <MapPin className="size-3.5 text-neutral-500" />
                          <span>{job.location || "Remote"}</span>
                        </div>
                        <span>•</span>
                        <div className="flex items-center gap-1">
                          <Banknote className="size-3.5 text-neutral-500" />
                          <span className="font-medium text-white">{salaryText}</span>
                        </div>
                      </div>

                      {/* Badges: Type & Workmode */}
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {job.type && (
                          <span className="rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                            {job.type}
                          </span>
                        )}
                        {job.isRemote && (
                          <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                            Remote
                          </span>
                        )}
                        {job.description && (
                          <span className="hidden line-clamp-1 max-w-md text-xs text-neutral-500 md:inline">
                            {job.description}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Actions (Bookmark, Details, Apply) */}
                  <div className="mt-4 flex items-center justify-end gap-2.5 sm:mt-0 sm:shrink-0">
                    {/* Bookmark Toggle */}
                    <button
                      type="button"
                      onClick={() => toggleBookmark(jobId, job.title)}
                      title={isBookmarked ? "Remove Bookmark" : "Save Job"}
                      className={`flex size-9 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
                        isBookmarked
                          ? "border-indigo-500/40 bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30"
                          : "border-white/10 bg-[#161622] text-neutral-400 hover:border-white/20 hover:text-white"
                      }`}
                    >
                      <Bookmark
                        className="size-4"
                        fill={isBookmarked ? "currentColor" : "none"}
                      />
                    </button>

                    {/* View Details Link */}
                    <Link
                      href={`/browse-jobs/${jobId}`}
                      className="inline-flex h-9 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#161622] px-3.5 text-xs font-medium text-neutral-200 transition-colors hover:bg-[#20202e] hover:text-white"
                    >
                      <span>Details</span>
                    </Link>

                    {/* Apply Now Button */}
                    <button
                      type="button"
                      disabled={isApplied || isApplyingThis}
                      onClick={() => handleApply(job)}
                      className={`inline-flex h-9 cursor-pointer items-center justify-center rounded-xl px-4 text-xs font-semibold shadow-sm transition-colors ${
                        isApplied
                          ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 cursor-default"
                          : "bg-white text-black hover:bg-neutral-200 disabled:opacity-60"
                      }`}
                    >
                      {isApplyingThis ? (
                        <span className="flex items-center gap-1.5">
                          <span className="size-3 animate-spin rounded-full border-2 border-black border-t-transparent" />
                          <span>Applying...</span>
                        </span>
                      ) : isApplied ? (
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="size-3.5" />
                          <span>Applied</span>
                        </span>
                      ) : (
                        "Apply Now"
                      )}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="cursor-pointer rounded-lg border border-white/10 bg-[#0d0d12] px-3 py-1.5 text-xs text-neutral-300 disabled:opacity-40 hover:bg-neutral-800"
              >
                Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`size-7 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      currentPage === page
                        ? "bg-white text-black font-semibold"
                        : "border border-white/10 bg-[#0d0d12] text-neutral-400 hover:text-white"
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="cursor-pointer rounded-lg border border-white/10 bg-[#0d0d12] px-3 py-1.5 text-xs text-neutral-300 disabled:opacity-40 hover:bg-neutral-800"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
