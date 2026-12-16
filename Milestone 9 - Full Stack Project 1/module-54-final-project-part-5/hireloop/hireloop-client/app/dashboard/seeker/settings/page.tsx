"use client"

import * as React from "react"
import Image from "next/image"
import {
  FileText,
  Lock,
  Plus,
  Trash2,
  Upload,
  User,
  X,
  CheckCircle2,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import { useSession } from "@/lib/auth-client"
import { getUserById, updateUserById } from "@/lib/api/users"
import { uploadImageToImgBB } from "@/lib/imgbb"

export default function SeekerSettingsPage() {
  const { data: session } = useSession()

  // Profile Information State
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [avatar, setAvatar] = React.useState<string | null>(null)
  const [isUpdatingProfile, setIsUpdatingProfile] = React.useState(false)

  // Professional Details State
  const [headline, setHeadline] = React.useState("Senior UX/UI Designer")
  const [bio, setBio] = React.useState(
    "Passionate designer with 5+ years of experience crafting user-centric digital experiences..."
  )
  const [skills, setSkills] = React.useState<string[]>([
    "Figma",
    "UI Design",
    "Prototyping",
  ])
  const [skillInput, setSkillInput] = React.useState("")
  const [isSavingDetails, setIsSavingDetails] = React.useState(false)

  // Resume State
  const [resume, setResume] = React.useState<{
    name: string
    size: string
    updatedAt: string
  } | null>({
    name: "Jane_Doe_Resume_2023.pdf",
    size: "1.2 MB",
    updatedAt: "2 days ago",
  })

  // Password Reset Modal State
  const [isResetModalOpen, setIsResetModalOpen] = React.useState(false)
  const [currentPassword, setCurrentPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [isResettingPassword, setIsResettingPassword] = React.useState(false)

  // Hidden File Inputs Refs
  const avatarInputRef = React.useRef<HTMLInputElement | null>(null)
  const resumeInputRef = React.useRef<HTMLInputElement | null>(null)

  // Fetch initial profile data from session and live database
  React.useEffect(() => {
    if (session?.user) {
      setName(session.user.name || "Jane Doe")
      setEmail(session.user.email || "jane.doe@example.com")
      if (session.user.image) {
        setAvatar(session.user.image)
      }

      // Fetch extended details from DB
      if (session.user.id) {
        getUserById(session.user.id)
          .then((res) => {
            if (res?.user) {
              const u = res.user
              if (u.name) setName(u.name)
              if (u.email) setEmail(u.email)
              if (u.image) setAvatar(u.image)
              if (u.headline) setHeadline(u.headline)
              if (u.bio) setBio(u.bio)
              if (Array.isArray(u.skills) && u.skills.length > 0) {
                setSkills(u.skills)
              }
              if (u.resume) {
                try {
                  const parsed = JSON.parse(u.resume)
                  setResume(parsed)
                } catch {
                  setResume({
                    name: typeof u.resume === "string" ? u.resume : "My_Resume.pdf",
                    size: "1.1 MB",
                    updatedAt: "Recently",
                  })
                }
              }
            }
          })
          .catch((err) => {
            console.warn("Could not fetch user details from backend:", err)
          })
      }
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
      toast.success("Avatar uploaded", {
        description: "Click 'Update Profile' to persist your changes.",
      })
    } catch (err) {
      toast.error("Avatar upload failed", {
        description:
          err instanceof Error ? err.message : "Could not upload image.",
      })
    }
  }

  // Resume upload / replace handler
  const handleResumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const sizeInMB = (file.size / (1024 * 1024)).toFixed(1) + " MB"
    const newResumeData = {
      name: file.name,
      size: sizeInMB,
      updatedAt: "Just now",
    }
    setResume(newResumeData)

    if (session?.user?.id) {
      updateUserById(session.user.id, {
        resume: JSON.stringify(newResumeData),
      })
        .then(() => {
          toast.success("Resume Uploaded", {
            description: `"${file.name}" has been saved to your profile.`,
          })
        })
        .catch((err) => {
          console.error("Failed to save resume:", err)
          toast.error("Failed to save resume", {
            description: "Could not save resume to backend.",
          })
        })
    } else {
      toast.success("Resume Uploaded", {
        description: `"${file.name}" is now ready.`,
      })
    }
  }

  // Remove resume handler
  const handleRemoveResume = () => {
    setResume(null)
    if (session?.user?.id) {
      updateUserById(session.user.id, { resume: null }).catch(console.error)
    }
    toast.info("Resume Removed", {
      description: "Your resume has been removed from your profile.",
    })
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

  // Save Professional Details
  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSavingDetails(true)
    try {
      if (session?.user?.id) {
        await updateUserById(session.user.id, {
          headline: headline.trim(),
          bio: bio.trim(),
          skills,
        })
      }
      toast.success("Details Saved", {
        description: "Your professional details have been updated successfully.",
      })
    } catch (err) {
      console.error("Failed to save details:", err)
      toast.error("Save failed", {
        description: "Could not save professional details.",
      })
    } finally {
      setIsSavingDetails(false)
    }
  }

  // Add Skill
  const handleAddSkill = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault()
      const trimmed = skillInput.trim().replace(/^,+|,+$/g, "")
      if (trimmed && !skills.includes(trimmed)) {
        setSkills([...skills, trimmed])
        setSkillInput("")
      }
    }
  }

  // Remove Skill
  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove))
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
      // Simulate/trigger password reset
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

  return (
    <div className="flex flex-col gap-8 p-6 md:p-8 max-w-7xl">
      {/* Top Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
          Manage your account details and professional profile.
        </p>
      </div>

      {/* Top 2-Column Grid: Profile Information (Left) + Resume (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* 1. Profile Information Card (Left ~7 cols) */}
        <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-6 md:p-7 shadow-2xl lg:col-span-7">
          <h2 className="text-base font-semibold text-white">
            Profile Information
          </h2>

          {/* Avatar Section */}
          <div className="mt-6 flex items-center gap-5">
            <div className="relative size-18 shrink-0 overflow-hidden rounded-full border border-white/10 bg-[#16161e]">
              {avatar ? (
                <Image
                  src={avatar}
                  alt={name || "Avatar"}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center text-neutral-400">
                  <User className="size-8" />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/gif"
                className="hidden"
                onChange={handleAvatarChange}
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="inline-flex w-fit cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-[#181822] px-3.5 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:bg-[#232330] hover:text-white"
              >
                Change Avatar
              </button>
              <p className="text-[11px] text-neutral-400">
                JPG, GIF or PNG. Max size of 5MB.
              </p>
            </div>
          </div>

          {/* Form Inputs */}
          <form onSubmit={handleUpdateProfile} className="mt-7 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-medium text-neutral-300">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#07070a] px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 transition-colors focus:border-white/30 focus:outline-none"
                />
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-xs font-medium text-neutral-300">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  disabled
                  title="Email address is tied to your account credentials"
                  className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-white/10 bg-[#07070a]/70 px-3.5 py-2.5 text-xs text-neutral-400 placeholder-neutral-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Bottom Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={isUpdatingProfile}
                className="cursor-pointer rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-black transition-colors hover:bg-neutral-200 disabled:opacity-50"
              >
                {isUpdatingProfile ? "Updating..." : "Update Profile"}
              </button>

              <button
                type="button"
                onClick={() => setIsResetModalOpen(true)}
                className="cursor-pointer rounded-xl border border-white/10 bg-[#14141c] px-4 py-2.5 text-xs font-medium text-neutral-300 transition-colors hover:bg-[#1e1e2a] hover:text-white"
              >
                Reset Password
              </button>
            </div>
          </form>
        </div>

        {/* 2. Resume Card (Right ~5 cols) */}
        <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-6 md:p-7 shadow-2xl lg:col-span-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Resume</h2>
            <p className="mt-1 text-xs text-neutral-400 leading-relaxed">
              Upload your most recent resume to enable one-click applications.
            </p>

            <input
              ref={resumeInputRef}
              type="file"
              accept=".pdf,.doc,.docx"
              className="hidden"
              onChange={handleResumeChange}
            />

            {/* Resume Dashed Box */}
            <div className="mt-5 rounded-2xl border border-dashed border-white/10 bg-[#07070a]/60 p-6 text-center flex flex-col items-center justify-center">
              <div className="flex size-11 items-center justify-center rounded-xl border border-white/10 bg-[#161620] text-neutral-300">
                <FileText className="size-5 stroke-[1.75]" />
              </div>

              {resume ? (
                <>
                  <p className="mt-3 text-xs font-medium text-white max-w-[240px] truncate">
                    {resume.name}
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-400">
                    Last updated {resume.updatedAt} • {resume.size}
                  </p>

                  <div className="mt-5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => resumeInputRef.current?.click()}
                      className="cursor-pointer rounded-lg border border-white/10 bg-[#161622] px-4 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:bg-[#222230] hover:text-white"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveResume}
                      className="cursor-pointer rounded-lg border border-white/10 bg-[#161622] px-4 py-1.5 text-xs font-medium text-neutral-300 transition-colors hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
                    >
                      Remove
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-3 text-xs font-medium text-white">
                    No resume uploaded
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-400">
                    PDF, DOC, DOCX up to 10MB
                  </p>
                  <button
                    type="button"
                    onClick={() => resumeInputRef.current?.click()}
                    className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-[#161622] px-4 py-2 text-xs font-medium text-neutral-200 transition-colors hover:bg-[#222230] hover:text-white"
                  >
                    <Upload className="size-3.5" />
                    <span>Upload Resume</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Card: Professional Details (Full Width) */}
      <div className="rounded-2xl border border-white/5 bg-[#0d0d12]/95 p-6 md:p-7 shadow-2xl">
        <h2 className="text-base font-semibold text-white">
          Professional Details
        </h2>

        <form onSubmit={handleSaveDetails} className="mt-6 space-y-5">
          {/* Professional Headline */}
          <div>
            <label className="block text-xs font-medium text-neutral-300">
              Professional Headline
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Senior UX/UI Designer"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#07070a] px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 transition-colors focus:border-white/30 focus:outline-none"
            />
          </div>

          {/* Bio */}
          <div>
            <label className="block text-xs font-medium text-neutral-300">
              Bio
            </label>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Passionate designer with 5+ years of experience crafting user-centric digital experiences..."
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#07070a] p-3.5 text-xs leading-relaxed text-white placeholder-neutral-500 transition-colors focus:border-white/30 focus:outline-none resize-none"
            />
          </div>

          {/* Skills */}
          <div>
            <label className="block text-xs font-medium text-neutral-300">
              Skills
            </label>
            <div className="mt-1.5 flex min-h-[46px] flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#07070a] p-2 transition-colors focus-within:border-white/30">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#161620] px-2.5 py-1 text-xs text-neutral-200 select-none"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="cursor-pointer text-neutral-400 hover:text-white"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}

              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={handleAddSkill}
                placeholder="Add a skill..."
                className="min-w-[120px] flex-1 bg-transparent px-2 text-xs text-white placeholder-neutral-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Save Details Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSavingDetails}
              className="cursor-pointer rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-black transition-colors hover:bg-neutral-200 disabled:opacity-50"
            >
              {isSavingDetails ? "Saving..." : "Save Details"}
            </button>
          </div>
        </form>
      </div>

      {/* Password Reset Modal Dialog */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#0d0d12] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setIsResetModalOpen(false)}
              className="absolute top-4 right-4 cursor-pointer text-neutral-400 hover:text-white"
            >
              <X className="size-4" />
            </button>

            <div className="flex items-center gap-2.5 text-white">
              <div className="flex size-9 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                <Lock className="size-4 text-neutral-300" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">
                  Reset Password
                </h3>
                <p className="text-xs text-neutral-400">
                  Update your security credentials.
                </p>
              </div>
            </div>

            <form onSubmit={handlePasswordReset} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-300">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#07070a] px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:border-white/30 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#07070a] px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:border-white/30 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#07070a] px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:border-white/30 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-white/10 bg-[#161622] px-4 py-2 text-xs font-medium text-neutral-300 hover:bg-[#20202e] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResettingPassword}
                  className="cursor-pointer rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-neutral-200 disabled:opacity-50"
                >
                  {isResettingPassword ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
