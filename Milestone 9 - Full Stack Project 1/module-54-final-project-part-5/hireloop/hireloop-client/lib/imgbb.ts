/**
 * Upload an image file to ImgBB using NEXT_PUBLIC_IMGBB_API_KEY and return the hosted URL.
 */
export async function uploadImageToImgBB(file: File): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY
  if (!apiKey) {
    throw new Error("ImgBB API key (NEXT_PUBLIC_IMGBB_API_KEY) is not configured.")
  }

  const body = new FormData()
  body.append("image", file)

  const res = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      body,
    }
  )

  const data = await res.json().catch(() => null)
  const uploadedUrl = data?.data?.display_url || data?.data?.url

  if (!res.ok || !data?.success || !uploadedUrl) {
    throw new Error(
      data?.error?.message || "Failed to upload image to ImgBB."
    )
  }

  return uploadedUrl
}
