"use client"

import Image from "next/image"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ShoppingCart, Heart, Eye, Star } from "lucide-react"
import { useStore } from "@/components/store-provider"
import { getBookCover, getBookStock, getDiscountedPrice } from "@/lib/books"
import type { BookWithCategory } from "@/types/database"

interface BookCardProps {
  book: BookWithCategory
  showDescription?: boolean
}

export function BookCard({ book, showDescription = false }: BookCardProps) {
  const { addToCart, toggleWishlist, isInWishlist } = useStore()
  const coverUrl = getBookCover(book)
  const stock = getBookStock(book)
  const inStock = stock > 0
  const isOnSale = (book.discount_percentage ?? 0) > 0
  const discountedPrice = getDiscountedPrice(book)
  const wishlisted = isInWishlist(book.id)

  // Deterministic rating seeded by book id for display consistency
  const rating = 3.5 + (book.id.charCodeAt(0) % 15) / 10

  return (
    <Card className="group overflow-hidden border-border hover:shadow-xl transition-all duration-300 bg-card">
      <div className="relative aspect-[2/3] overflow-hidden bg-secondary/30">
        <Link href={`/books/${book.id}`}>
          {coverUrl ? (
            <Image
              src={coverUrl}
              alt={book.title}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="flex items-center justify-center h-full bg-gradient-to-br from-primary/5 to-primary/20">
              <span className="text-5xl font-serif text-primary/40">
                {book.title.charAt(0)}
              </span>
            </div>
          )}
        </Link>

        {/* Sale / stock badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {isOnSale && (
            <Badge className="bg-accent text-accent-foreground">
              -{book.discount_percentage}%
            </Badge>
          )}
          {!inStock && (
            <Badge variant="secondary">Out of Stock</Badge>
          )}
        </div>

        {/* Hover actions */}
        <div className="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="h-8 w-8 rounded-full shadow-md"
            onClick={() => toggleWishlist(book)}
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart
              className={`h-4 w-4 ${wishlisted ? "fill-primary text-primary" : ""}`}
            />
          </Button>
          <Button
            size="icon"
            variant="secondary"
            className="h-8 w-8 rounded-full shadow-md"
            asChild
          >
            <Link href={`/books/${book.id}`}>
              <Eye className="h-4 w-4" />
              <span className="sr-only">Quick view</span>
            </Link>
          </Button>
        </div>

        {/* Add to cart button */}
        <div className="absolute bottom-0 left-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 translate-y-2 group-hover:translate-y-0">
          <Button
            type="button"
            className="w-full"
            size="sm"
            disabled={!inStock}
            onClick={() => addToCart(book, 1)}
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            {inStock ? "Add to cart" : "Out of stock"}
          </Button>
        </div>
      </div>

      <CardContent className="p-4">
        <div className="flex flex-col gap-1.5">
          {/* Rating */}
          <div className="flex items-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`h-3 w-3 ${
                  i < Math.floor(rating)
                    ? "text-yellow-400 fill-yellow-400"
                    : "text-muted-foreground/30"
                }`}
              />
            ))}
            <span className="text-xs text-muted-foreground ml-1">
              ({(book.id.charCodeAt(1) % 20) + 1})
            </span>
          </div>

          {/* Title */}
          <Link href={`/books/${book.id}`}>
            <h3 className="font-semibold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
              {book.title}
            </h3>
          </Link>

          {/* Author */}
          <p className="text-sm text-muted-foreground">{book.author}</p>

          {/* Description (optional) */}
          {showDescription && book.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
              {book.description}
            </p>
          )}

          {/* Price */}
          <div className="flex items-center gap-2 mt-2">
            <span className="font-bold text-primary text-lg">
              ${discountedPrice.toFixed(2)}
            </span>
            {isOnSale && (
              <span className="text-sm text-muted-foreground line-through">
                ${Number(book.price).toFixed(2)}
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
