"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export function Newsletter() {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return

    setIsLoading(true)
    setError(null)
    setMessage(null)

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || "Subscription failed")
      }
      setMessage(data.message || "Thank you for subscribing!")
      setEmail("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Subscription failed")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className="py-16 bg-secondary/50">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
          Join the community
        </h2>
        <p className="mt-4 text-muted-foreground">
          Enter your email address to receive regular updates, as well as news on
          upcoming events and specific offers.
        </p>

        {message ? (
          <p className="mt-8 text-primary font-medium">{message}</p>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-8 flex flex-col sm:flex-row gap-3 justify-center"
          >
            <Input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="max-w-sm bg-background"
              required
              disabled={isLoading}
            />
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Subscribing..." : "Subscribe"}
            </Button>
          </form>
        )}

        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
      </div>
    </section>
  )
}
