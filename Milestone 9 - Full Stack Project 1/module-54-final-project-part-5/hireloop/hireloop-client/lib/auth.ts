import { betterAuth } from "better-auth"
import { MongoClient } from "mongodb"
import { mongodbAdapter } from "@better-auth/mongo-adapter"
import { admin } from "better-auth/plugins"

const client = new MongoClient(process.env.MONGODB_URI as string)
const db = client.db(process.env.MONGODB_DBNAME as string)

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: ["seeker", "recruiter", "admin"],
        defaultValue: "seeker",
        required: false,
        input: true,
      },
      premium: {
        type: "boolean",
        defaultValue: false,
        required: false,
      },
      isPremium: {
        type: "boolean",
        defaultValue: false,
        required: false,
      },
      plan: {
        type: "string",
        defaultValue: "free",
        required: false,
      },
      headline: {
        type: "string",
        defaultValue: "",
        required: false,
      },
      bio: {
        type: "string",
        defaultValue: "",
        required: false,
      },
      skills: {
        type: "string[]",
        defaultValue: [],
        required: false,
      },
      resume: {
        type: "string",
        defaultValue: "",
        required: false,
      },
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const requestedRole = String(user.role || "seeker").toLowerCase()
          const safeRole = requestedRole === "recruiter" ? "recruiter" : "seeker"
          return {
            data: {
              ...user,
              role: safeRole,
            },
          }
        },
      },
    },
  },
  plugins: [
    admin(),
  ],
  database: mongodbAdapter(db, {
    client,
  }),
})
