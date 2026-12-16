import { NextResponse } from "next/server"
import { headers } from "next/headers"
import { MongoClient, ObjectId } from "mongodb"
import { auth } from "@/lib/auth"

const client = new MongoClient(process.env.MONGODB_URI as string)
const db = client.db(process.env.MONGODB_DBNAME as string)
const usersCollection = db.collection(
  process.env.MONGODB_DB_USER_COLLECTION || "user"
)

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    })

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json().catch(() => ({}))
    const requestedRole = String(body?.role || "seeker").toLowerCase()

    if (requestedRole !== "seeker" && requestedRole !== "recruiter") {
      return NextResponse.json(
        { error: "Only seeker or recruiter roles can be selected on sign-up." },
        { status: 403 }
      )
    }

    await client.connect()
    const userId = session.user.id
    const query = ObjectId.isValid(userId)
      ? { _id: new ObjectId(userId) }
      : { _id: userId as unknown as ObjectId }

    await usersCollection.updateOne(query, {
      $set: { role: requestedRole, updatedAt: new Date() },
    })

    return NextResponse.json({ success: true, role: requestedRole })
  } catch (err) {
    console.error("Failed to set sign-up role:", err)
    return NextResponse.json(
      { error: "Failed to set account role." },
      { status: 500 }
    )
  }
}
