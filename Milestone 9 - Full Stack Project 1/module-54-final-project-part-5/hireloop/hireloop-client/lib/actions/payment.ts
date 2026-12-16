const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000'

export const checkoutVerify = async (sessionId: string) => {
  if (!sessionId) {
    return { success: false, message: 'Session ID is required' }
  }
  try {
    const response = await fetch(`${BASE_URL}/payment/checkout-verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sessionId }),
      cache: 'no-store',
    })

    const text = await response.text()
    try {
      return JSON.parse(text)
    } catch {
      console.warn('Backend returned non-JSON response:', text.slice(0, 100))
      return {
        success: false,
        message: `Server returned ${response.status} (${response.statusText || 'non-JSON'})`,
      }
    }
  } catch (err) {
    console.error('Error in checkoutVerify:', err)
    return {
      success: false,
      message: err instanceof Error ? err.message : String(err),
    }
  }
}