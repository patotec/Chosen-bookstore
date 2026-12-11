"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useStore } from "@/components/store-provider"
import { getBookCover, getBookStock, getDiscountedPrice } from "@/lib/books"
import { Minus, Plus, ShoppingBag, Trash2, ArrowRight } from "lucide-react"
import { toast } from "sonner"

const FREE_SHIPPING_THRESHOLD = 35
const SHIPPING_FEE = 4.99

export default function CartPage() {
  const router = useRouter()
  const { cart, subtotal, updateQuantity, removeFromCart, clearCart, isHydrated } =
    useStore()
  const [isCheckingOut, setIsCheckingOut] = useState(false)

  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : SHIPPING_FEE
  const total = subtotal + shipping

  const handleCheckout = async () => {
    if (cart.length === 0) return
    setIsCheckingOut(true)
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            book_id: item.book.id,
            quantity: item.quantity,
          })),
        }),
      })

      if (response.status === 401) {
        toast.info("Please sign in to complete your order.")
        router.push("/auth/login?next=/cart")
        return
      }

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Checkout failed")
      }

      clearCart()
      toast.success("Order placed successfully!")
      router.push(`/account/orders/${data.orderId}`)
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to place order")
    } finally {
      setIsCheckingOut(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground">Shopping Cart</h1>
            <p className="mt-2 text-muted-foreground">
              Review your books before checking out
            </p>
          </div>

          {!isHydrated ? (
            <div className="py-12 text-center text-muted-foreground">
              Loading your cart...
            </div>
          ) : cart.length === 0 ? (
            <Card className="py-16 text-center">
              <CardContent className="flex flex-col items-center gap-4">
                <ShoppingBag className="h-12 w-12 text-muted-foreground" />
                <div>
                  <h2 className="text-xl font-semibold text-foreground">
                    Your cart is empty
                  </h2>
                  <p className="text-muted-foreground mt-1">
                    Explore our catalog to find your next great read.
                  </p>
                </div>
                <Button asChild className="mt-2">
                  <Link href="/books">
                    Browse Books
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-4">
                {cart.map(({ book, quantity }) => {
                  const coverUrl = getBookCover(book)
                  const unitPrice = getDiscountedPrice(book)
                  const maxStock = getBookStock(book)

                  return (
                    <Card key={book.id}>
                      <CardContent className="p-4 flex gap-4">
                        <Link
                          href={`/books/${book.id}`}
                          className="relative w-20 aspect-[2/3] shrink-0 rounded overflow-hidden bg-secondary"
                        >
                          {coverUrl ? (
                            <Image
                              src={coverUrl}
                              alt={book.title}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex items-center justify-center h-full text-2xl font-serif text-muted-foreground">
                              {book.title.charAt(0)}
                            </div>
                          )}
                        </Link>

                        <div className="flex-1 flex flex-col justify-between min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <Link
                                href={`/books/${book.id}`}
                                className="font-semibold text-foreground hover:text-primary line-clamp-1"
                              >
                                {book.title}
                              </Link>
                              <p className="text-sm text-muted-foreground">
                                {book.author}
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeFromCart(book.id)}
                              className="text-muted-foreground hover:text-destructive shrink-0"
                              aria-label={`Remove ${book.title}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>

                          <div className="flex items-center justify-between gap-4 mt-4">
                            <div className="flex items-center border border-border rounded-md">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => updateQuantity(book.id, quantity - 1)}
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </Button>
                              <span className="w-9 text-center text-sm font-medium">
                                {quantity}
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                disabled={maxStock > 0 && quantity >= maxStock}
                                onClick={() => updateQuantity(book.id, quantity + 1)}
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </Button>
                            </div>

                            <div className="text-right">
                              <p className="font-semibold text-foreground">
                                ${(unitPrice * quantity).toFixed(2)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                ${unitPrice.toFixed(2)} each
                              </p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>

              <div>
                <Card className="sticky top-24">
                  <CardHeader>
                    <CardTitle>Order Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="font-medium">${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Shipping</span>
                      <span className="font-medium">
                        {shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}
                      </span>
                    </div>
                    {shipping > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Add ${(FREE_SHIPPING_THRESHOLD - subtotal).toFixed(2)} more for
                        free shipping.
                      </p>
                    )}
                    <Separator />
                    <div className="flex justify-between text-base font-bold">
                      <span>Total</span>
                      <span>${total.toFixed(2)}</span>
                    </div>
                  </CardContent>
                  <CardFooter className="flex flex-col gap-3">
                    <Button
                      className="w-full"
                      size="lg"
                      onClick={handleCheckout}
                      disabled={isCheckingOut}
                    >
                      {isCheckingOut ? "Placing Order..." : "Place Order"}
                    </Button>
                    <Button variant="outline" className="w-full" asChild>
                      <Link href="/books">Continue Shopping</Link>
                    </Button>
                  </CardFooter>
                </Card>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
