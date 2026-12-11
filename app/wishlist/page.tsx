"use client"

import Image from "next/image"
import Link from "next/link"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useStore } from "@/components/store-provider"
import { getBookCover, getBookStock, getDiscountedPrice } from "@/lib/books"
import { Heart, ShoppingCart, Trash2, ArrowRight } from "lucide-react"

export default function WishlistPage() {
  const { wishlist, addToCart, toggleWishlist, isHydrated } = useStore()

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground">My Wishlist</h1>
            <p className="mt-2 text-muted-foreground">
              Books you&apos;ve saved for later
            </p>
          </div>

          {!isHydrated ? (
            <div className="py-12 text-center text-muted-foreground">
              Loading your wishlist...
            </div>
          ) : wishlist.length === 0 ? (
            <Card className="py-16 text-center">
              <CardContent className="flex flex-col items-center gap-4">
                <Heart className="h-12 w-12 text-muted-foreground" />
                <div>
                  <h2 className="text-xl font-semibold text-foreground">
                    Your wishlist is empty
                  </h2>
                  <p className="text-muted-foreground mt-1">
                    Tap the heart icon on any book to save it here.
                  </p>
                </div>
                <Button asChild className="mt-2">
                  <Link href="/books">
                    Explore Books
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlist.map((book) => {
                const coverUrl = getBookCover(book)
                const price = getDiscountedPrice(book)
                const inStock = getBookStock(book) > 0

                return (
                  <Card key={book.id} className="overflow-hidden">
                    <CardContent className="p-4 flex gap-4">
                      <Link
                        href={`/books/${book.id}`}
                        className="relative w-24 aspect-[2/3] shrink-0 rounded overflow-hidden bg-secondary"
                      >
                        {coverUrl ? (
                          <Image
                            src={coverUrl}
                            alt={book.title}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full text-3xl font-serif text-muted-foreground">
                            {book.title.charAt(0)}
                          </div>
                        )}
                      </Link>
                      <div className="flex-1 flex flex-col justify-between min-w-0">
                        <div>
                          <Link
                            href={`/books/${book.id}`}
                            className="font-semibold text-foreground hover:text-primary line-clamp-2"
                          >
                            {book.title}
                          </Link>
                          <p className="text-sm text-muted-foreground mt-0.5">
                            {book.author}
                          </p>
                          <p className="text-base font-bold text-primary mt-2">
                            ${price.toFixed(2)}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 mt-4">
                          <Button
                            size="sm"
                            className="flex-1"
                            disabled={!inStock}
                            onClick={() => addToCart(book, 1)}
                          >
                            <ShoppingCart className="h-4 w-4 mr-1.5" />
                            {inStock ? "Add to Cart" : "Out of Stock"}
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => toggleWishlist(book)}
                            aria-label={`Remove ${book.title} from wishlist`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
