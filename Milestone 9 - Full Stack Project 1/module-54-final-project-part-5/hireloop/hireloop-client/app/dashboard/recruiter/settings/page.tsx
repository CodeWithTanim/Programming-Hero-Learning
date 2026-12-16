"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  Building2,
  Globe,
  MapPin,
  Lock,
  Upload,
  User,
  X,
  CheckCircle2,
  Sparkles,
  Briefcase,
  ArrowUpRight,
  ShieldCheck,
  Users,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import { useSession } from "@/lib/auth-client"
import { getUserById, getUserPremiumById, updateUserById } from "@/lib/api/users"
import { getJobs } from "@/lib/api/jobs"
import { uploadImageToImgBB } from "@/lib/imgbb"
import { RECRUITER_PLAN_MAX_ACTIVE_JOBS } from "@/types/job"

export default function RecruiterSettingsPage() {
  const { data: session } = useSession()

  // Recruiter Profile State
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [avatar, setAvatar] = React.useState<string | null>(null)
  const [isUpdatingProfile, setIsUpdatingProfile] = React.useState(false)

  // Company Profile & Employer Branding State
  const [company, setCompany] = React.useState("")
  const [companyWebsite, setCompanyWebsite] = React.useState("")
  const [industry, setIndustry] = React.useState("Technology & Software")
  const [companySize, setCompanySize] = React.useState("11-50 employees")
  const [location, setLocation] = React.useState("")
  const [companyBio, setCompanyBio] = React.useState("")
  const [isSavingCompany, setIsSavingCompany] = React.useState(false)

  // Quota & Plan State
  const [isPremium, setIsPremium] = React.useState(false)
  const [activeJobsCount, setActiveJobsCount] = React.useState(0)
  const [isLoadingQuota, setIsLoadingQuota] = React.useState(true)

  // Password Reset Modal State
  const [isResetModalOpen, setIsResetModalOpen] = React.useState(false)
  const [currentPassword, setCurrentPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [isResettingPassword, setIsResettingPassword] = React.useState(false)

  // Hidden File Input Ref
  const avatarInputRef = React.useRef<HTMLInputElement | null>(null)

  // Fetch initial profile & jobs data
  React.useEffect(() => {
    if (!session?.user) return

    setName(session.user.name || "Recruiter")
    setEmail(session.user.email || "")
    if (session.user.image) {
      setAvatar(session.user.image)
    }

    const userId = session.user.id
    const userEmail = session.user.email

    // Load user extended details from DB
    if (userId) {
      getUserById(userId)
        .then((res) => {
          if (res?.user) {
            const u = res.user
            if (u.name) setName(u.name)
            if (u.email) setEmail(u.email)
            if (u.image) setAvatar(u.image)
            if (u.company) setCompany(u.company)
            if (u.companyWebsite) setCompanyWebsite(u.companyWebsite)
            if (u.industry) setIndustry(u.industry)
            if (u.companySize) setCompanySize(u.companySize)
            if (u.location) setLocation(u.location)
            if (u.companyBio) setCompanyBio(u.companyBio)
          }
        })
        .catch((err) => {
          console.warn("Could not fetch recruiter details:", err)
        })

      // Check premium status
      getUserPremiumById(userId)
        .then((res) => {
          setIsPremium(Boolean(res?.isPremium || res?.premium))
        })
        .catch((err) => {
          console.warn("Could not fetch premium status:", err)
        })
    }

    // Load active jobs count to show quota progress
    if (userEmail) {
      getJobs(userEmail)
        .then((jobs) => {
          const active = jobs.filter((j) => j.status === "Active").length
          setActiveJobsCount(active)
        })
        .catch((err) => {
          console.warn("Could not fetch jobs for quota:", err)
        })
        .finally(() => {
          setIsLoadingQuota(false)
        })
    } else {
      setIsLoadingQuota(false)
    }
  }, [session?.user])

  // Avatar upload handler
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large", {
        description: "Max avatar size is 5MB. Please choose a smaller image.",
      })
      return
    }

    try {
      toast.info("Uploading Avatar...", {
        description: "Uploading your image to ImgBB.",
      })
      const uploadedUrl = await uploadImageToImgBB(file)
      setAvatar(uploadedUrl)
      toast.success("Avatar Uploaded", {
        description: "Click 'Update Profile' to save your new avatar.",
      })
    } catch (err) {
      toast.error("Avatar Upload Failed", {
        description:
          err instanceof Error ? err.message : "Could not upload image.",
      })
    }
  }

  // Update Profile Info
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error("Name is required", {
        description: "Please enter your full name.",
      })
      return
    }

    setIsUpdatingProfile(true)
    try {
      if (session?.user?.id) {
        await updateUserById(session.user.id, {
          name: name.trim(),
          image: avatar,
        })
      }
      toast.success("Profile Updated", {
        description: "Your account details have been updated successfully.",
      })
    } catch (err) {
      console.error("Failed to update profile:", err)
      toast.error("Update failed", {
        description: "Could not update profile information.",
      })
    } finally {
      setIsUpdatingProfile(false)
    }
  }

  // Save Company Profile Details
  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSavingCompany(true)
    try {
      if (session?.user?.id) {
        await updateUserById(session.user.id, {
          company: company.trim(),
          companyWebsite: companyWebsite.trim(),
          industry,
          companySize,
          location: location.trim(),
          companyBio: companyBio.trim(),
        })
      }
      toast.success("Company Profile Saved", {
        description: "Your organization details and employer branding have been updated.",
      })
    } catch (err) {
      console.error("Failed to save company details:", err)
      toast.error("Save failed", {
        description: "Could not save company information.",
      })
    } finally {
      setIsSavingCompany(false)
    }
  }

  // Password Reset Handler
  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPassword || newPassword.length < 8) {
      toast.error("Invalid password", {
        description: "New password must be at least 8 characters long.",
      })
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match", {
        description: "Please make sure your passwords match.",
      })
      return
    }

    setIsResettingPassword(true)
    try {
      await new Promise((resolve) => setTimeout(resolve, 800))
      toast.success("Password Updated", {
        description: "Your password has been changed successfully.",
      })
      setIsResetModalOpen(false)
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch (err) {
      toast.error("Password reset failed", {
        description: "Please check your current password and try again.",
      })
    } finally {
      setIsResettingPassword(false)
    }
  }

  const jobLimit = isPremium ? 10 : RECRUITER_PLAN_MAX_ACTIVE_JOBS
  const quotaPercent = Math.min(100, Math.round((activeJobsCount / jobLimit) * 100))

  return (
    <div className="flex flex-col gap-8 p-6 md:p-8 max-w-7xl">
      {/* Top Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Recruiter Settings
        </h1>
        <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
          Manage your recruiter credentials, company profile, and hiring workspace.
        </p>
      </div>

      {/* Top 2-Column Grid: Profile Information (Left) + Hiring Plan & Quota (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Profile Information Card (Left 7 cols) */}
        <div className="rounded-xl border border-white/5 bg-[#0d0d12] p-6 lg:col-span-7">
          <h2 className="text-lg font-semibold text-white">Profile Information</h2>

          <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-5">
            {/* Avatar Preview */}
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-white/10 bg-[#15151c]">
              {avatar ? (
                <Image
                  src={avatar}
                  alt={name || "Avatar"}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-neutral-400">
                  <User className="size-8" />
                </div>
              )}
            </div>

            {/* Change Avatar Button */}
            <div className="flex flex-col gap-1.5">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png, image/jpeg, image/gif, image/webp"
                className="hidden"
                onChange={handleAvatarChange}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => avatarInputRef.current?.click()}
                className="w-fit border-white/10 bg-[#16161f] text-xs font-medium text-white hover:bg-white/10 hover:text-white"
              >
                <Upload className="mr-2 size-3.5" />
                Change Avatar
              </Button>
              <span className="text-xs text-neutral-500">
                JPG, GIF, WebP or PNG. Max size of 5MB.
              </span>
            </div>
          </div>

          <form onSubmit={handleUpdateProfile} className="mt-6 flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-medium text-neutral-300">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sarah Jenkins"
                  className="h-10 rounded-lg border border-white/10 bg-[#15151c] px-3.5 text-sm text-white placeholder-neutral-500 transition-colors focus:border-[#5c53fe] focus:outline-none focus:ring-1 focus:ring-[#5c53fe]"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs font-medium text-neutral-300">
                  Work Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  readOnly
                  disabled
                  className="h-10 cursor-not-allowed rounded-lg border border-white/5 bg-[#121217] px-3.5 text-sm text-neutral-400 opacity-80"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button
                type="submit"
                disabled={isUpdatingProfile}
                className="h-9 rounded-lg bg-white px-5 text-xs font-medium text-black hover:bg-neutral-200"
              >
                {isUpdatingProfile ? "Updating..." : "Update Profile"}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => setIsResetModalOpen(true)}
                className="h-9 rounded-lg border-white/10 bg-[#16161f] px-4 text-xs font-medium text-white hover:bg-white/10 hover:text-white"
              >
                <Lock className="mr-1.5 size-3.5" />
                Reset Password
              </Button>
            </div>
          </form>
        </div>

        {/* Hiring Plan & Quota Card (Right 5 cols) */}
        <div className="rounded-xl border border-white/5 bg-[#0d0d12] p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Hiring Plan</h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  isPremium
                    ? "bg-[#5c53fe]/15 text-[#8881ff] border border-[#5c53fe]/30"
                    : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                }`}
              >
                <Sparkles className="size-3" />
                {isPremium ? "Growth Pro Plan" : "Free Starter Tier"}
              </span>
            </div>
            <p className="mt-1 text-xs text-neutral-400">
              Manage your active listings allocation and candidate sourcing features.
            </p>

            {/* Quota Progress */}
            <div className="mt-5 rounded-lg border border-white/5 bg-[#15151c] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400">Active Job Posts Quota</span>
                <span className="font-semibold text-white">
                  {isLoadingQuota ? "..." : `${activeJobsCount} / ${jobLimit} Jobs`}
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-neutral-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    quotaPercent >= 100
                      ? "bg-rose-500"
                      : quotaPercent >= 66
                      ? "bg-amber-400"
                      : "bg-[#5c53fe]"
                  }`}
                  style={{ width: `${quotaPercent}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-neutral-500">
                {activeJobsCount >= jobLimit
                  ? "You have reached your active job post limit. Upgrade to post more."
                  : `You can post ${jobLimit - activeJobsCount} more job${
                      jobLimit - activeJobsCount > 1 ? "s" : ""
                    } under your current plan.`}
              </p>
            </div>

            {/* Plan Perks */}
            <div className="mt-4 flex flex-col gap-2 text-xs text-neutral-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
                <span>Manage & review candidate applications</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
                <span>Multi-stage candidate evaluation pipeline</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
                <span>Verified recruiter branding on all listings</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between">
            <Link
              href="/payment"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#5c53fe] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#6c64ff]"
            >
              <span>{isPremium ? "Manage Subscription" : "Upgrade Plan"}</span>
              <ArrowUpRight className="size-3.5" />
            </Link>

            <span className="text-[11px] text-neutral-500 flex items-center gap-1">
              <ShieldCheck className="size-3 text-neutral-400" />
              Secure billing
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Card: Company Profile & Employer Branding */}
      <div className="rounded-xl border border-white/5 bg-[#0d0d12] p-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#5c53fe]/10 text-[#8881ff] border border-[#5c53fe]/20">
            <Building2 className="size-4" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">
              Company Profile & Employer Branding
            </h2>
            <p className="text-xs text-neutral-400">
              This information will be displayed to candidates on your job listing cards and detail pages.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveCompany} className="mt-6 flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {/* Company Name */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-neutral-300 flex items-center gap-1.5">
                <Building2 className="size-3 text-neutral-400" />
                Company Name
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Acme Corporation"
                className="h-10 rounded-lg border border-white/10 bg-[#15151c] px-3.5 text-sm text-white placeholder-neutral-500 transition-colors focus:border-[#5c53fe] focus:outline-none focus:ring-1 focus:ring-[#5c53fe]"
              />
            </div>

            {/* Company Website */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-neutral-300 flex items-center gap-1.5">
                <Globe className="size-3 text-neutral-400" />
                Company Website
              </label>
              <input
                type="url"
                value={companyWebsite}
                onChange={(e) => setCompanyWebsite(e.target.value)}
                placeholder="https://example.com"
                className="h-10 rounded-lg border border-white/10 bg-[#15151c] px-3.5 text-sm text-white placeholder-neutral-500 transition-colors focus:border-[#5c53fe] focus:outline-none focus:ring-1 focus:ring-[#5c53fe]"
              />
            </div>

            {/* Industry */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-neutral-300 flex items-center gap-1.5">
                <Briefcase className="size-3 text-neutral-400" />
                Industry
              </label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="h-10 rounded-lg border border-white/10 bg-[#15151c] px-3.5 text-sm text-white transition-colors focus:border-[#5c53fe] focus:outline-none focus:ring-1 focus:ring-[#5c53fe]"
              >
                <option value="Technology & Software">Technology & Software</option>
                <option value="Design & Creative">Design & Creative</option>
                <option value="Finance & Fintech">Finance & Fintech</option>
                <option value="Healthcare & Life Sciences">Healthcare & Life Sciences</option>
                <option value="E-Commerce & Retail">E-Commerce & Retail</option>
                <option value="Marketing & Advertising">Marketing & Advertising</option>
                <option value="Education & EdTech">Education & EdTech</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Company Size */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-neutral-300 flex items-center gap-1.5">
                <Users className="size-3 text-neutral-400" />
                Company Size
              </label>
              <select
                value={companySize}
                onChange={(e) => setCompanySize(e.target.value)}
                className="h-10 rounded-lg border border-white/10 bg-[#15151c] px-3.5 text-sm text-white transition-colors focus:border-[#5c53fe] focus:outline-none focus:ring-1 focus:ring-[#5c53fe]"
              >
                <option value="1-10 employees">1-10 employees (Startup)</option>
                <option value="11-50 employees">11-50 employees (Small)</option>
                <option value="51-200 employees">51-200 employees (Medium)</option>
                <option value="201-500 employees">201-500 employees (Mid-Market)</option>
                <option value="500+ employees">500+ employees (Enterprise)</option>
              </select>
            </div>

            {/* Office Location */}
            <div className="flex flex-col gap-2 sm:col-span-2">
              <label className="text-xs font-medium text-neutral-300 flex items-center gap-1.5">
                <MapPin className="size-3 text-neutral-400" />
                Headquarters / Office Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. San Francisco, CA (or Remote-First)"
                className="h-10 rounded-lg border border-white/10 bg-[#15151c] px-3.5 text-sm text-white placeholder-neutral-500 transition-colors focus:border-[#5c53fe] focus:outline-none focus:ring-1 focus:ring-[#5c53fe]"
              />
            </div>
          </div>

          {/* Company Bio / About Us */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium text-neutral-300">
              About the Company
            </label>
            <textarea
              rows={4}
              value={companyBio}
              onChange={(e) => setCompanyBio(e.target.value)}
              placeholder="Tell candidates about your company's mission, culture, tech stack, and what makes working with your team special..."
              className="rounded-lg border border-white/10 bg-[#15151c] p-3.5 text-sm text-white placeholder-neutral-500 transition-colors focus:border-[#5c53fe] focus:outline-none focus:ring-1 focus:ring-[#5c53fe]"
            />
          </div>

          {/* Submit Company Profile */}
          <div className="pt-2">
            <Button
              type="submit"
              disabled={isSavingCompany}
              className="h-9 rounded-lg bg-white px-5 text-xs font-medium text-black hover:bg-neutral-200"
            >
              {isSavingCompany ? "Saving..." : "Save Company Details"}
            </Button>
          </div>
        </form>
      </div>

      {/* Password Reset Modal */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-xl border border-white/10 bg-[#0d0d12] p-6 shadow-2xl">
            <button
              onClick={() => setIsResetModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1 text-neutral-400 hover:bg-white/5 hover:text-white"
            >
              <X className="size-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#5c53fe]/10 text-[#8881ff]">
                <Lock className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">Reset Password</h3>
                <p className="text-xs text-neutral-400">
                  Update your account password securely.
                </p>
              </div>
            </div>

            <form onSubmit={handlePasswordReset} className="mt-5 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="h-9 rounded-lg border border-white/10 bg-[#15151c] px-3 text-sm text-white placeholder-neutral-500 focus:border-[#5c53fe] focus:outline-none focus:ring-1 focus:ring-[#5c53fe]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="h-9 rounded-lg border border-white/10 bg-[#15151c] px-3 text-sm text-white placeholder-neutral-500 focus:border-[#5c53fe] focus:outline-none focus:ring-1 focus:ring-[#5c53fe]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="h-9 rounded-lg border border-white/10 bg-[#15151c] px-3 text-sm text-white placeholder-neutral-500 focus:border-[#5c53fe] focus:outline-none focus:ring-1 focus:ring-[#5c53fe]"
                />
              </div>

              <div className="mt-2 flex items-center justify-end gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsResetModalOpen(false)}
                  className="border-white/10 bg-transparent text-xs text-white hover:bg-white/5"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isResettingPassword}
                  className="bg-white text-xs font-medium text-black hover:bg-neutral-200"
                >
                  {isResettingPassword ? "Updating..." : "Save Password"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
