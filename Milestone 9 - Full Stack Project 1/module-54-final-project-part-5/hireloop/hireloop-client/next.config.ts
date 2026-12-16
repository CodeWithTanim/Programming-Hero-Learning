import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i.ibb.co" },
      { protocol: "https", hostname: "*.googleusercontent.com" },
    ],
  },
  experimental: {
    agentUpgrade: "security",
  },
  async redirects() {
    return [
      {
        source: "/get-started",
        destination: "/sign-up",
        permanent: false,
      },
      {
        source: "/jobs",
        destination: "/browse-jobs",
        permanent: false,
      },
    ]
  },
}

export default nextConfig
