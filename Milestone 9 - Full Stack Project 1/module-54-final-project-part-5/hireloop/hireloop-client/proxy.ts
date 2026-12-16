import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"

function normalizeRole(role?: string | null): "admin" | "recruiter" | "seeker" {
  const r = (role || "seeker").toLowerCase()
  if (r === "admin") return "admin"
  if (r === "recruiter" || r === "recuiter") return "recruiter"
  return "seeker"
}

function getRoleHomePath(role: "admin" | "recruiter" | "seeker"): string {
  if (role === "admin") return "/dashboard/admin"
  if (role === "recruiter") return "/dashboard/recruiter"
  return "/dashboard/seeker"
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const session = await auth.api.getSession({
    headers: request.headers,
  })

  if (!session?.user) {
    const signInUrl = new URL("/sign-in", request.url)
    signInUrl.searchParams.set("callbackUrl", pathname)
    return NextResponse.redirect(signInUrl)
  }

  const role = normalizeRole(session.user.role)

  if (pathname.startsWith("/dashboard/admin") && role !== "admin") {
    return NextResponse.redirect(new URL(getRoleHomePath(role), request.url))
  }

  if (pathname.startsWith("/dashboard/recruiter") && role !== "recruiter") {
    return NextResponse.redirect(new URL(getRoleHomePath(role), request.url))
  }

  if (pathname.startsWith("/dashboard/seeker") && role !== "seeker") {
    return NextResponse.redirect(new URL(getRoleHomePath(role), request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/dashboard/:path*"],
}
