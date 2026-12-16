"use client"

import * as React from "react"
import Link from "next/link"
import { Building2, Download, ExternalLink, Globe, MapPin } from "lucide-react"

import {
  AdminStatCard,
  AdminTopBar,
  downloadCsv,
} from "@/app/components/AdminShared"
import { Button } from "@/components/ui/button"
import type { UserRecord } from "@/lib/api/users"
import type { JobListing } from "@/types/job"

interface AdminCompaniesClientProps {
  users: UserRecord[]
  jobs: JobListing[]
}

interface CompanySummary {
  key: string
  name: string
  industry: string
  location: string
  website: string
  size: string
  recruiterEmail: string
  activeJobs: number
  totalJobs: number
  totalApplicants: number
}

export function AdminCompaniesClient({
  users,
  jobs,
}: AdminCompaniesClientProps) {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [industryFilter, setIndustryFilter] = React.useState("All")

  const companies = React.useMemo<CompanySummary[]>(() => {
    const map = new Map<string, CompanySummary>()

    for (const u of users) {
      const companyName = u.company?.trim()
      if (!companyName) continue
      const key = companyName.toLowerCase()
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: companyName,
          industry: u.industry?.trim() || "Technology",
          location: u.location?.trim() || "Remote",
          website: u.companyWebsite?.trim() || "",
          size: u.companySize?.trim() || "—",
          recruiterEmail: u.email,
          activeJobs: 0,
          totalJobs: 0,
          totalApplicants: 0,
        })
      }
    }

    for (const job of jobs) {
      const companyName = job.company?.trim()
      if (!companyName) continue
      const key = companyName.toLowerCase()
      const existing = map.get(key) || {
        key,
        name: companyName,
        industry: job.category?.trim() || "General",
        location: job.location?.trim() || (job.isRemote ? "Remote" : "—"),
        website: "",
        size: "—",
        recruiterEmail: job.postedBy || "—",
        activeJobs: 0,
        totalJobs: 0,
        totalApplicants: 0,
      }

      existing.totalJobs += 1
      if ((job.status || "Active").toLowerCase() === "active") {
        existing.activeJobs += 1
      }
      existing.totalApplicants += job.applicantsCount || 0
      map.set(key, existing)
    }

    return Array.from(map.values()).sort((a, b) => b.totalJobs - a.totalJobs)
  }, [users, jobs])

  const industries = React.useMemo(() => {
    const set = new Set<string>()
    for (const c of companies) {
      if (c.industry) set.add(c.industry)
    }
    return Array.from(set).sort()
  }, [companies])

  const filteredCompanies = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return companies.filter((c) => {
      if (industryFilter !== "All" && c.industry !== industryFilter) {
        return false
      }
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.industry.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q) ||
          c.recruiterEmail.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [companies, searchQuery, industryFilter])

  const stats = React.useMemo(() => {
    const recruitersCount = users.filter((u) => {
      const r = (u.role || "").toLowerCase()
      return r === "recruiter" || r === "recuiter"
    }).length

    const activeListings = companies.reduce((s, c) => s + c.activeJobs, 0)
    const totalApplicants = companies.reduce(
      (s, c) => s + c.totalApplicants,
      0
    )

    return {
      totalCompanies: companies.length,
      recruitersCount,
      activeListings,
      totalApplicants,
    }
  }, [companies, users])

  const handleExportCsv = () => {
    downloadCsv(
      `hireloop-companies-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Company",
        "Industry",
        "Location",
        "Recruiter Email",
        "Active Jobs",
        "Total Jobs",
        "Total Applicants",
      ],
      filteredCompanies.map((c) => [
        c.name,
        c.industry,
        c.location,
        c.recruiterEmail,
        c.activeJobs,
        c.totalJobs,
        c.totalApplicants,
      ])
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#010103] text-white">
      <AdminTopBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search companies, industries, or locations..."
        rightLabel="Admin View"
      />

      <div className="flex w-full flex-1 flex-col gap-6 p-6 md:p-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Companies
            </h1>
            <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
              Directory of registered employers and organizations hiring on HireLoop.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              aria-label="Filter by industry"
              className="h-9 cursor-pointer rounded-lg border border-white/10 bg-[#0d0d12] px-3 text-xs font-medium text-neutral-200 focus:border-white/25 focus:outline-none"
            >
              <option value="All">All Industries</option>
              {industries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>

            <Button
              type="button"
              onClick={handleExportCsv}
              className="h-9 gap-1.5 rounded-lg bg-white px-4 text-xs font-semibold text-black hover:bg-neutral-200"
            >
              <Download className="size-3.5" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* 4 Stat Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <AdminStatCard
            title="Total Companies"
            value={stats.totalCompanies.toLocaleString()}
            note="Active employers"
            badgeTone="emerald"
          />
          <AdminStatCard
            title="Recruiter Accounts"
            value={stats.recruitersCount.toLocaleString()}
            note="Verified hiring contacts"
            badgeTone="emerald"
          />
          <AdminStatCard
            title="Active Job Listings"
            value={stats.activeListings.toLocaleString()}
            note="Open positions"
            badgeTone="neutral"
          />
          <AdminStatCard
            title="Total Applicants"
            value={stats.totalApplicants.toLocaleString()}
            note="Across all companies"
            badgeTone="amber"
          />
        </div>

        {/* Companies Table */}
        <div className="overflow-hidden rounded-xl border border-white/5 bg-[#0d0d12]">
          {filteredCompanies.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-xl border border-white/10 bg-[#15151c] text-neutral-400">
                <Building2 className="size-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-white">
                No companies found
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                Companies appear here as recruiters configure profiles or post jobs.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/5 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e78]">
                    <th className="py-3.5 px-5">Company</th>
                    <th className="py-3.5 px-4">Industry</th>
                    <th className="py-3.5 px-4">Location</th>
                    <th className="py-3.5 px-4">Primary Contact</th>
                    <th className="py-3.5 px-4">Active / Total Jobs</th>
                    <th className="py-3.5 px-4">Applicants</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredCompanies.map((company) => (
                    <tr
                      key={company.key}
                      className="transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#161622] text-xs font-semibold text-white">
                            {company.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-white">
                              {company.name}
                            </span>
                            {company.website && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-neutral-400">
                                <Globe className="size-3" />
                                {company.website.replace(/^https?:\/\//, "")}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 text-xs text-neutral-300">
                        {company.industry}
                      </td>

                      <td className="py-4 px-4 text-xs text-neutral-400">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3 text-neutral-500" />
                          {company.location}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-xs text-neutral-400">
                        {company.recruiterEmail}
                      </td>

                      <td className="py-4 px-4 text-xs font-medium text-white">
                        <span className="text-emerald-400">
                          {company.activeJobs}
                        </span>{" "}
                        <span className="text-neutral-500">
                          / {company.totalJobs}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-xs text-neutral-300">
                        {company.totalApplicants}
                      </td>

                      <td className="py-4 px-5 text-right">
                        <Link
                          href="/dashboard/admin/jobs"
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#07070a] px-2.5 py-1 text-xs font-medium text-neutral-300 transition-colors hover:border-white/20 hover:text-white"
                        >
                          <ExternalLink className="size-3" />
                          View Jobs
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
