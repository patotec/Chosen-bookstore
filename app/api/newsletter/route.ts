import { NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"

const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = newsletterSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email address." },
        { status: 400 }
      )
    }

    const email = parsed.data.email.toLowerCase()
    const supabase = await createClient()

    const { error } = await supabase
      .from("newsletter_subscribers")
      .insert({ email })

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({
          message: "You're already subscribed to our newsletter!",
        })
      }
      return NextResponse.json(
        { error: "Unable to subscribe right now. Please try again later." },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { message: "Thank you for subscribing!" },
      { status: 201 }
    )
  } catch {
    return NextResponse.json(
      { error: "Unable to process subscription." },
      { status: 500 }
    )
  }
}
