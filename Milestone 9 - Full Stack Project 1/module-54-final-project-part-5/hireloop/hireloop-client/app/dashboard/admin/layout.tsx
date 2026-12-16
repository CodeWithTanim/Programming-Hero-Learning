import { requireAdmin } from "@/lib/core/server"

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireAdmin()

  return <>{children}</>
}
