"use client"

import * as React from "react"
import Image from "next/image"
import {
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
} from "lucide-react"

import { AdminTopBar } from "@/app/components/AdminShared"
import { SignOutButton } from "@/components/sign-out-button"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import { getUserById, updateUserById } from "@/lib/api/users"
import { useSession } from "@/lib/auth-client"
import { uploadImageToImgBB } from "@/lib/imgbb"

export default function AdminSettingsPage() {
  const { data: session } = useSession()
  const [searchQuery, setSearchQuery] = React.useState("")
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [avatar, setAvatar] = React.useState<string | null>(null)
  const [headline, setHeadline] = React.useState("")
  const [bio, setBio] = React.useState("")
  const [isSaving, setIsSaving] = React.useState(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = React.useState(false)
  const avatarInputRef = React.useRef<HTMLInputElement | null>(null)

  const displayName = name || session?.user?.name || "Admin"
  const displayEmail = email || session?.user?.email || ""
  const displayAvatar = avatar || session?.user?.image || null

  React.useEffect(() => {
    if (!session?.user?.id) return

    getUserById(session.user.id)
      .then((res) => {
        if (res?.user) {
          const u = res.user
          if (u.name) setName(u.name)
          if (u.email) setEmail(u.email)
          if (u.image) setAvatar(u.image)
          if (u.headline) setHeadline(u.headline)
          if (u.bio) setBio(u.bio)
        }
      })
      .catch((err) => {
        console.warn("Failed to load admin profile:", err)
      })
  }, [session?.user?.id])

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large", {
        description: "Max avatar size is 5MB. Please choose a smaller image.",
      })
      return
    }
    setIsUploadingAvatar(true)
    try {
      const uploadedUrl = await uploadImageToImgBB(file)
      setAvatar(uploadedUrl)
      toast.success("Avatar uploaded", {
        description: "Click 'Save Changes' to persist your new profile image.",
      })
    } catch (err) {
      toast.error("Upload failed", {
        description:
          err instanceof Error ? err.message : "Could not upload image.",
      })
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session?.user?.id) return

    setIsSaving(true)
    try {
      await updateUserById(session.user.id, {
        name: displayName.trim(),
        headline: headline.trim(),
        bio: bio.trim(),
        image: displayAvatar || undefined,
      })
      toast.success("Admin Profile Saved", {
        description: "Your administrator profile has been updated.",
      })
    } catch (err) {
      toast.error("Update failed", {
        description:
          err instanceof Error ? err.message : "Could not save profile.",
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#010103] text-white">
      <AdminTopBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search settings..."
        rightLabel="Admin View"
      />

      <div className="flex w-full flex-1 flex-col gap-6 p-6 md:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Admin Settings
            </h1>
            <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
              Manage your administrator profile and review platform configuration.
            </p>
          </div>
          <SignOutButton
            variant="outline"
            label="Sign Out"
            className="border-white/10 bg-[#0d0d12] text-xs text-neutral-200 hover:bg-white/10 hover:text-white"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Profile Form */}
          <form
            onSubmit={handleSaveProfile}
            className="flex flex-col gap-5 rounded-xl border border-white/5 bg-[#0d0d12] p-6 lg:col-span-2"
          >
            <div className="flex items-center gap-2 border-b border-white/5 pb-4">
              <User className="size-4 text-[#8f88ff]" />
              <h2 className="text-sm font-semibold text-white">
                Administrator Profile
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-[#161622] text-base font-bold text-white">
                  {displayAvatar ? (
                    <Image
                      src={displayAvatar}
                      alt={displayName}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <span>{displayName.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-white">
                    {displayName}
                  </span>
                  <span className="text-xs text-neutral-400">{displayEmail}</span>
                </div>
              </div>

              <div>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="sr-only"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isUploadingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  className="gap-1.5 border-white/10 bg-[#07070a] text-xs text-neutral-200 hover:bg-white/10 hover:text-white"
                >
                  <Upload className="size-3.5" />
                  {isUploadingAvatar ? "Uploading..." : "Change Avatar"}
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  Full Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="h-9 rounded-lg border border-white/10 bg-[#07070a] px-3 text-xs text-white placeholder-neutral-500 focus:border-white/25 focus:outline-none"
                />
              </div>

              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  Admin Email
                </label>
                <input
                  type="email"
                  value={displayEmail}
                  disabled
                  className="h-9 rounded-lg border border-white/10 bg-[#07070a]/60 px-3 text-xs text-neutral-400"
                />
              </div>
            </div>

            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-neutral-300">
                Role Title / Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Platform Administrator"
                className="h-9 rounded-lg border border-white/10 bg-[#07070a] px-3 text-xs text-white placeholder-neutral-500 focus:border-white/25 focus:outline-none"
              />
            </div>

            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-neutral-300">
                Notes / Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Internal administrator bio..."
                className="rounded-lg border border-white/10 bg-[#07070a] p-3 text-xs text-white placeholder-neutral-500 focus:border-white/25 focus:outline-none"
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={isSaving}
                className="h-9 rounded-lg bg-white px-5 text-xs font-semibold text-black hover:bg-neutral-200"
              >
                {isSaving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>

          {/* Platform Governance Summary */}
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-white/5 bg-[#0d0d12] p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">
                  Access & Security
                </h3>
              </div>
              <ul className="mt-3 space-y-2.5 text-xs text-neutral-400">
                <li className="flex items-center justify-between">
                  <span>Auth Provider</span>
                  <span className="font-medium text-neutral-200">
                    Better Auth
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Role Enforcement</span>
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                    <CheckCircle2 className="size-3" /> Active
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Session Role</span>
                  <span className="font-medium text-amber-300 uppercase">
                    {session?.user?.role || "admin"}
                  </span>
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-white/5 bg-[#0d0d12] p-5">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-[#8f88ff]" />
                <h3 className="text-sm font-semibold text-white">
                  Platform Plan Limits
                </h3>
              </div>
              <ul className="mt-3 space-y-2.5 text-xs text-neutral-400">
                <li className="flex items-center justify-between">
                  <span>Recruiter Active Jobs</span>
                  <span className="font-medium text-neutral-200">10 max</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Free Seeker Applications</span>
                  <span className="font-medium text-neutral-200">10 max</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Payment Gateway</span>
                  <span className="inline-flex items-center gap-1 font-medium text-neutral-200">
                    <CreditCard className="size-3" /> Stripe
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
