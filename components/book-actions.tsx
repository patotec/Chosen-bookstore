"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ShoppingCart, Heart, Minus, Plus } from "lucide-react"
import { useStore } from "@/components/store-provider"
import { getBookStock } from "@/lib/books"
import type { Book } from "@/types/database"

export function BookActions({ book }: { book: Book }) {
  const { addToCart, toggleWishlist, isInWishlist } = useStore()
  const stock = getBookStock(book)
  const inStock = stock > 0
  const [quantity, setQuantity] = useState(1)
  const wishlisted = isInWishlist(book.id)

  const decrement = () => setQuantity((q) => Math.max(1, q - 1))
  const increment = () => setQuantity((q) => Math.min(stock, q + 1))

  return (
    <div className="flex flex-col gap-4 mt-auto">
      {inStock && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-foreground">Quantity</span>
          <div className="flex items-center border border-border rounded-md">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={decrement}
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="w-10 text-center text-sm font-medium">{quantity}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={increment}
              disabled={quantity >= stock}
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <Button
          type="button"
          size="lg"
          className="flex-1"
          disabled={!inStock}
          onClick={() => addToCart(book, quantity)}
        >
          <ShoppingCart className="mr-2 h-5 w-5" />
          {inStock ? "Add to Cart" : "Out of Stock"}
        </Button>
        <Button
          type="button"
          size="lg"
          variant="outline"
          onClick={() => toggleWishlist(book)}
        >
          <Heart
            className={`mr-2 h-5 w-5 ${wishlisted ? "fill-primary text-primary" : ""}`}
          />
          {wishlisted ? "Saved" : "Wishlist"}
        </Button>
      </div>
    </div>
  )
}
