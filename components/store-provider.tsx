"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"
import { toast } from "sonner"
import type { Book, CartItem } from "@/types/database"
import { getBookStock, getDiscountedPrice } from "@/lib/books"

const CART_STORAGE_KEY = "pageturner_cart_v1"
const WISHLIST_STORAGE_KEY = "pageturner_wishlist_v1"

interface StoreContextValue {
  cart: CartItem[]
  wishlist: Book[]
  cartCount: number
  wishlistCount: number
  subtotal: number
  isHydrated: boolean
  addToCart: (book: Book, quantity?: number) => void
  removeFromCart: (bookId: string) => void
  updateQuantity: (bookId: string, quantity: number) => void
  clearCart: () => void
  toggleWishlist: (book: Book) => void
  isInWishlist: (bookId: string) => boolean
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([])
  const [wishlist, setWishlist] = useState<Book[]>([])
  const [isHydrated, setIsHydrated] = useState(false)

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY)
      if (savedCart) {
        const parsed = JSON.parse(savedCart)
        if (Array.isArray(parsed)) setCart(parsed)
      }
      const savedWishlist = localStorage.getItem(WISHLIST_STORAGE_KEY)
      if (savedWishlist) {
        const parsed = JSON.parse(savedWishlist)
        if (Array.isArray(parsed)) setWishlist(parsed)
      }
    } catch {
      // Ignore corrupt localStorage entries
    } finally {
      setIsHydrated(true)
    }
  }, [])

  useEffect(() => {
    if (!isHydrated) return
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
    } catch {
      // Ignore quota errors
    }
  }, [cart, isHydrated])

  useEffect(() => {
    if (!isHydrated) return
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist))
    } catch {
      // Ignore quota errors
    }
  }, [wishlist, isHydrated])

  const addToCart = useCallback((book: Book, quantity = 1) => {
    const stock = getBookStock(book)
    if (stock <= 0) {
      toast.error(`"${book.title}" is currently out of stock.`)
      return
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.book.id === book.id)
      const nextQty = Math.min(stock, (existing?.quantity ?? 0) + quantity)
      if (existing) {
        return prev.map((item) =>
          item.book.id === book.id ? { ...item, book, quantity: nextQty } : item
        )
      }
      return [...prev, { book, quantity: Math.max(1, Math.min(stock, quantity)) }]
    })
    toast.success(`Added "${book.title}" to cart`)
  }, [])

  const removeFromCart = useCallback((bookId: string) => {
    setCart((prev) => prev.filter((item) => item.book.id !== bookId))
  }, [])

  const updateQuantity = useCallback((bookId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.book.id !== bookId))
      return
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.book.id !== bookId) return item
        const maxStock = getBookStock(item.book)
        const clamped = maxStock > 0 ? Math.min(quantity, maxStock) : quantity
        return { ...item, quantity: clamped }
      })
    )
  }, [])

  const clearCart = useCallback(() => {
    setCart([])
  }, [])

  const toggleWishlist = useCallback((book: Book) => {
    setWishlist((prev) => {
      const exists = prev.some((b) => b.id === book.id)
      if (exists) {
        toast.info(`Removed "${book.title}" from wishlist`)
        return prev.filter((b) => b.id !== book.id)
      }
      toast.success(`Saved "${book.title}" to wishlist`)
      return [book, ...prev]
    })
  }, [])

  const isInWishlist = useCallback(
    (bookId: string) => wishlist.some((b) => b.id === bookId),
    [wishlist]
  )

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  )

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + getDiscountedPrice(item.book) * item.quantity,
        0
      ),
    [cart]
  )

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      wishlist,
      cartCount,
      wishlistCount: wishlist.length,
      subtotal,
      isHydrated,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      toggleWishlist,
      isInWishlist,
    }),
    [
      cart,
      wishlist,
      cartCount,
      subtotal,
      isHydrated,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      toggleWishlist,
      isInWishlist,
    ]
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) {
    throw new Error("useStore must be used within a StoreProvider")
  }
  return ctx
}
