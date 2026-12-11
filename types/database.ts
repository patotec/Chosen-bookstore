export interface Category {
  id: string
  name: string
  slug: string
  description: string | null
  created_at: string
}

export interface Book {
  id: string
  title: string
  author: string
  price: number
  discount_percentage: number
  stock: number
  stock_quantity: number
  category_id: string | null
  description: string | null
  cover_image: string | null
  cover_image_url: string | null
  isbn: string | null
  publication_year: number | null
  is_featured: boolean
  created_at: string
}

export interface BookWithCategory extends Book {
  category: Category | null
}

export interface Profile {
  id: string
  email: string | null
  role: 'admin' | 'user'
  created_at: string
}

export type OrderStatus = 'pending' | 'processing' | 'completed' | 'cancelled'

export interface Order {
  id: string
  user_id: string
  total: number
  total_amount?: number | null
  status: OrderStatus
  created_at: string
  items?: OrderItem[]
  profile?: Profile | null
}

export interface OrderItem {
  id: string
  order_id: string
  book_id: string
  quantity: number
  price: number
  created_at: string
  book?: Book | null
}

export interface CartItem {
  book: Book
  quantity: number
}
