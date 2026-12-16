import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { stripe } from '@/lib/stripe';
import { getSession } from '@/lib/core/server';

export async function POST() {
  const userSession = await getSession()
  const headersList = await headers()
  const origin = headersList.get('origin') || "http://localhost:3000"

  if (!userSession?.user?.id) {
    return NextResponse.redirect(`${origin}/sign-in?callbackUrl=/payment`, 303)
  }

  try {
    // Create Checkout Sessions from body params.
    const session = await stripe.checkout.sessions.create({
      line_items: [
        {
          // Provide the exact Price ID of the product to sell
          price: 'price_1UduaqFfnKrhwgX6JxZthsCC',
          quantity: 1,
        },
      ],
      mode: 'payment',
      customer_email: userSession.user.email,
      metadata: {
        userId: userSession.user.id,
      },
      success_url: `${origin}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/payment/cancel`,
      integration_identifier: 'hireloop_web_001',
    });
    return NextResponse.redirect(session.url as string, 303)
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err))
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
