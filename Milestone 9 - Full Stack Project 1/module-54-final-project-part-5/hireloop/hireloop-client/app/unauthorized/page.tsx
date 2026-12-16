import Link from "next/link"
import { ShieldAlert } from "lucide-react"

import { Button } from "@/components/ui/button"

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#010103] px-6 text-center text-white">
      <div className="flex max-w-md flex-col items-center rounded-2xl border border-white/10 bg-[#0d0d12] p-8 shadow-2xl">
        <div className="flex size-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
          <ShieldAlert className="size-7" />
        </div>

        <h1 className="mt-5 text-2xl font-bold tracking-tight text-white">
          Unauthorized Access
        </h1>
        <p className="mt-2 text-sm text-neutral-400">
          You don&apos;t have permission to view this page or your session has
          expired. Please sign in with an authorized account.
        </p>

        <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          <Button
            render={<Link href="/dashboard" />}
            className="bg-white text-xs font-semibold text-black hover:bg-neutral-200"
          >
            Go to Dashboard
          </Button>
          <Button
            variant="outline"
            render={<Link href="/sign-in" />}
            className="border-white/10 bg-transparent text-xs text-neutral-300 hover:bg-white/5 hover:text-white"
          >
            Sign In
          </Button>
        </div>
      </div>
    </div>
  )
}
