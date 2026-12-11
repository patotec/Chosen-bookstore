import { Suspense } from "react"
import Link from "next/link"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { BookCard } from "@/components/book-card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { createClient } from "@/lib/supabase/server"
import { X } from "lucide-react"
import type { BookWithCategory, Category } from "@/types/database"

interface BooksFilterParams {
  category?: string
  sort?: string
  q?: string
  featured?: string
  sale?: string
  author?: string
}

interface BooksPageProps {
  searchParams: Promise<BooksFilterParams>
}

function buildBooksUrl(
  current: BooksFilterParams,
  updates: Partial<BooksFilterParams>
): string {
  const merged = { ...current, ...updates }
  const params = new URLSearchParams()
  if (merged.category) params.set("category", merged.category)
  if (merged.sort && merged.sort !== "newest") params.set("sort", merged.sort)
  if (merged.q) params.set("q", merged.q)
  if (merged.featured === "true") params.set("featured", "true")
  if (merged.sale === "true") params.set("sale", "true")
  if (merged.author) params.set("author", merged.author)
  const qs = params.toString()
  return qs ? `/books?${qs}` : "/books"
}

async function getBooks(filters: BooksFilterParams): Promise<BookWithCategory[]> {
  const supabase = await createClient()

  let query = supabase.from("books").select(`
    *,
    category:categories(*)
  `)

  if (filters.category) {
    const { data: category } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", filters.category)
      .single()

    if (category) {
      query = query.eq("category_id", category.id)
    } else {
      return []
    }
  }

  if (filters.featured === "true") {
    query = query.eq("is_featured", true)
  }

  if (filters.sale === "true") {
    query = query.gt("discount_percentage", 0)
  }

  if (filters.author) {
    query = query.ilike("author", `%${filters.author.trim()}%`)
  }

  if (filters.q && filters.q.trim()) {
    const safeQ = filters.q.trim().replace(/[,%()]/g, " ")
    query = query.or(
      `title.ilike.%${safeQ}%,author.ilike.%${safeQ}%,description.ilike.%${safeQ}%`
    )
  }

  switch (filters.sort) {
    case "price-asc":
      query = query.order("price", { ascending: true })
      break
    case "price-desc":
      query = query.order("price", { ascending: false })
      break
    case "title":
      query = query.order("title", { ascending: true })
      break
    case "newest":
    default:
      query = query.order("created_at", { ascending: false })
      break
  }

  const { data } = await query
  return (data as BookWithCategory[]) || []
}

async function getCategories(): Promise<Category[]> {
  const supabase = await createClient()
  const { data } = await supabase.from("categories").select("*").order("name")
  return (data as Category[]) || []
}

function BookGridSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="aspect-[2/3] rounded-lg" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}

async function BookGrid({ filters }: { filters: BooksFilterParams }) {
  const books = await getBooks(filters)

  if (books.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No books matched your filters.</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link href="/books">View All Books</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
      {books.map((book) => (
        <BookCard key={book.id} book={book} />
      ))}
    </div>
  )
}

export default async function BooksPage({ searchParams }: BooksPageProps) {
  const filters = await searchParams
  const { category, sort, q, featured, sale, author } = filters
  const categories = await getCategories()

  const sortOptions = [
    { value: "newest", label: "Newest" },
    { value: "title", label: "Title A-Z" },
    { value: "price-asc", label: "Price: Low to High" },
    { value: "price-desc", label: "Price: High to Low" },
  ]

  const hasActiveFilters = Boolean(
    category || q || featured === "true" || sale === "true" || author
  )

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground">
              {q
                ? `Search results for "${q}"`
                : author
                ? `Books by ${author}`
                : featured === "true"
                ? "Featured Books"
                : sale === "true"
                ? "Books On Sale"
                : "Browse Books"}
            </h1>
            <p className="mt-2 text-muted-foreground">
              Discover our curated collection of books
            </p>

            {hasActiveFilters && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {q && (
                  <Link href={buildBooksUrl(filters, { q: undefined })}>
                    <Badge variant="secondary" className="gap-1 cursor-pointer">
                      Search: {q}
                      <X className="h-3 w-3" />
                    </Badge>
                  </Link>
                )}
                {author && (
                  <Link href={buildBooksUrl(filters, { author: undefined })}>
                    <Badge variant="secondary" className="gap-1 cursor-pointer">
                      Author: {author}
                      <X className="h-3 w-3" />
                    </Badge>
                  </Link>
                )}
                {featured === "true" && (
                  <Link href={buildBooksUrl(filters, { featured: undefined })}>
                    <Badge variant="secondary" className="gap-1 cursor-pointer">
                      Featured
                      <X className="h-3 w-3" />
                    </Badge>
                  </Link>
                )}
                {sale === "true" && (
                  <Link href={buildBooksUrl(filters, { sale: undefined })}>
                    <Badge variant="secondary" className="gap-1 cursor-pointer">
                      On Sale
                      <X className="h-3 w-3" />
                    </Badge>
                  </Link>
                )}
                <Link
                  href="/books"
                  className="text-xs text-primary hover:underline ml-1"
                >
                  Clear all
                </Link>
              </div>
            )}
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar Filters */}
            <aside className="lg:w-64 shrink-0">
              <div className="sticky top-24 space-y-6">
                {/* Collections */}
                <div>
                  <h3 className="font-semibold text-foreground mb-3">Highlights</h3>
                  <div className="flex flex-wrap lg:flex-col gap-2">
                    <Link
                      href={buildBooksUrl(filters, {
                        featured: featured === "true" ? undefined : "true",
                      })}
                    >
                      <Badge
                        variant={featured === "true" ? "default" : "outline"}
                        className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                      >
                        Featured
                      </Badge>
                    </Link>
                    <Link
                      href={buildBooksUrl(filters, {
                        sale: sale === "true" ? undefined : "true",
                      })}
                    >
                      <Badge
                        variant={sale === "true" ? "default" : "outline"}
                        className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                      >
                        On Sale
                      </Badge>
                    </Link>
                  </div>
                </div>

                {/* Categories */}
                <div>
                  <h3 className="font-semibold text-foreground mb-3">Categories</h3>
                  <div className="flex flex-wrap lg:flex-col gap-2">
                    <Link href={buildBooksUrl(filters, { category: undefined })}>
                      <Badge
                        variant={!category ? "default" : "outline"}
                        className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                      >
                        All Books
                      </Badge>
                    </Link>
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        href={buildBooksUrl(filters, { category: cat.slug })}
                      >
                        <Badge
                          variant={category === cat.slug ? "default" : "outline"}
                          className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          {cat.name}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Sort */}
                <div>
                  <h3 className="font-semibold text-foreground mb-3">Sort By</h3>
                  <div className="flex flex-wrap lg:flex-col gap-2">
                    {sortOptions.map((option) => (
                      <Link
                        key={option.value}
                        href={buildBooksUrl(filters, { sort: option.value })}
                      >
                        <Badge
                          variant={(sort || "newest") === option.value ? "default" : "outline"}
                          className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          {option.label}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </aside>

            {/* Book Grid */}
            <div className="flex-1">
              <Suspense fallback={<BookGridSkeleton />}>
                <BookGrid filters={filters} />
              </Suspense>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
