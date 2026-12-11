"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  BookOpen,
  Search,
  ShoppingCart,
  User,
  Menu,
  X,
  Heart,
  ChevronDown,
  Shield,
  LogOut,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useStore } from "@/components/store-provider"
import { createClient } from "@/lib/supabase/client"

export function Header() {
  const router = useRouter()
  const { cartCount, wishlistCount } = useStore()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    let active = true

    const loadAuth = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!active) return
      if (user) {
        setUserEmail(user.email ?? null)
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single()
        if (active) setIsAdmin(profile?.role === "admin")
      } else {
        setUserEmail(null)
        setIsAdmin(false)
      }
    }

    loadAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadAuth()
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = searchQuery.trim()
    setMobileMenuOpen(false)
    if (trimmed) {
      router.push(`/books?q=${encodeURIComponent(trimmed)}`)
    } else {
      router.push("/books")
    }
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    setUserEmail(null)
    setIsAdmin(false)
    setMobileMenuOpen(false)
    router.push("/")
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-50 w-full bg-background border-b border-border">
      {/* Top bar */}
      <div className="hidden lg:block bg-secondary/50 border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-10 items-center justify-between text-xs text-muted-foreground">
            <p>Free shipping on orders over $35</p>
            <div className="flex items-center gap-4">
              <Link href="/account/orders" className="hover:text-foreground transition-colors">
                Track Order
              </Link>
              <Link href="/books?sale=true" className="hover:text-foreground transition-colors">
                Special Offers
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main header */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 lg:h-20 items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <BookOpen className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold text-foreground">PageTurner</span>
          </Link>

          {/* Search Bar - Desktop */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-xl items-center gap-2 mx-8"
          >
            <div className="relative w-full flex">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-r-none border-r-0 bg-secondary/50"
                  >
                    Categories
                    <ChevronDown className="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuItem asChild>
                    <Link href="/categories">All Categories</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/books?category=fiction">Fiction</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/books?category=non-fiction">Non-Fiction</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/books?category=science-fiction">Science Fiction</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/books?category=mystery">Mystery</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/books?category=biography">Biography</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/books?category=self-help">Self-Help</Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <div className="relative flex-1">
                <Input
                  type="search"
                  placeholder="Search by title or author..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="rounded-l-none pl-4 pr-10 h-10"
                />
                <Button
                  type="submit"
                  size="icon"
                  className="absolute right-0 top-0 h-10 rounded-l-none"
                >
                  <Search className="h-4 w-4" />
                  <span className="sr-only">Search</span>
                </Button>
              </div>
            </div>
          </form>

          {/* Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <Button variant="ghost" size="icon" asChild className="hidden sm:flex relative">
              <Link href="/wishlist">
                <Heart className="h-5 w-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-primary text-[10px] font-medium text-primary-foreground flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
                <span className="sr-only">Wishlist</span>
              </Link>
            </Button>

            <Button variant="ghost" size="icon" asChild className="relative">
              <Link href="/cart">
                <ShoppingCart className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-primary text-[10px] font-medium text-primary-foreground flex items-center justify-center">
                  {cartCount}
                </span>
                <span className="sr-only">Cart</span>
              </Link>
            </Button>

            {userEmail ? (
              <>
                <Button variant="ghost" size="icon" asChild className="hidden sm:flex">
                  <Link href="/account" title={userEmail}>
                    <User className="h-5 w-5" />
                    <span className="sr-only">Account</span>
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSignOut}
                  className="hidden lg:flex items-center gap-1.5"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </>
            ) : (
              <Button asChild className="hidden lg:flex">
                <Link href="/auth/login">Sign In</Link>
              </Button>
            )}

            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              <span className="sr-only">Menu</span>
            </Button>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-8 py-3 border-t border-border">
          <Link
            href="/"
            className="text-sm font-medium text-foreground hover:text-primary transition-colors"
          >
            Home
          </Link>
          <Link
            href="/books"
            className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            Browse Books
          </Link>
          <Link
            href="/categories"
            className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            Categories
          </Link>
          <Link
            href="/books?featured=true"
            className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            Featured
          </Link>
          <Link
            href="/books?sort=newest"
            className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            New Arrivals
          </Link>
          <Link
            href="/books?sale=true"
            className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            On Sale
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1.5 ml-auto"
            >
              <Shield className="h-4 w-4" />
              Admin
            </Link>
          )}
        </nav>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden py-4 px-4 border-t border-border bg-background">
          <div className="flex flex-col gap-4">
            {/* Mobile Search */}
            <form onSubmit={handleSearch} className="relative flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search for books..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button type="submit" size="sm">
                Go
              </Button>
            </form>

            {/* Mobile Nav */}
            <nav className="flex flex-col gap-1">
              <Link
                href="/"
                className="px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary rounded-md transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                Home
              </Link>
              <Link
                href="/books"
                className="px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary rounded-md transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                Browse Books
              </Link>
              <Link
                href="/categories"
                className="px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary rounded-md transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                Categories
              </Link>
              <Link
                href="/books?featured=true"
                className="px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary rounded-md transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                Featured
              </Link>
              <Link
                href="/books?sale=true"
                className="px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary rounded-md transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                On Sale
              </Link>
              <Link
                href="/wishlist"
                className="px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary rounded-md transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                Wishlist ({wishlistCount})
              </Link>
              <Link
                href="/cart"
                className="px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary rounded-md transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                Cart ({cartCount})
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  className="px-3 py-2 text-sm font-medium text-primary hover:bg-secondary rounded-md transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Admin Dashboard
                </Link>
              )}
              {userEmail ? (
                <>
                  <Link
                    href="/account"
                    className="px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary rounded-md transition-colors"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    My Account
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="px-3 py-2 text-left text-sm font-medium text-muted-foreground hover:bg-secondary rounded-md transition-colors"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  href="/auth/login"
                  className="px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary rounded-md transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Sign In
                </Link>
              )}
            </nav>
          </div>
        </div>
      )}
    </header>
  )
}
