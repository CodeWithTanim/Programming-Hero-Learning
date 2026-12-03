const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000'

export interface PaymentRecord {
  _id: string
  sessionId: string
  status: string
  payment_status: string
  customer_email: string
  userId?: string
  payment_date: string | Date
  payment_intent?: string
  plan?: string
  amount?: number
}

export const getPayments = async (params?: {
  userId?: string
  email?: string
}): Promise<PaymentRecord[]> => {
  try {
    const query = new URLSearchParams()
    if (params?.userId) query.set('userId', params.userId)
    if (params?.email) query.set('email', params.email)
    const queryString = query.toString()
    const url = queryString
      ? `${BASE_URL}/payments?${queryString}`
      : `${BASE_URL}/payments`
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) return []
    return await res.json()
  } catch (err) {
    console.error('Failed to fetch payments:', err)
    return []
  }
}
