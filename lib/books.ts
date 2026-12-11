import type { Book, Order } from "@/types/database"

export function getBookCover(
  book: Pick<Book, "cover_image" | "cover_image_url">
): string | null {
  return book.cover_image_url || book.cover_image || null
}

export function getBookStock(
  book: Pick<Book, "stock" | "stock_quantity">
): number {
  const qty = typeof book.stock_quantity === "number" ? book.stock_quantity : 0
  const legacy = typeof book.stock === "number" ? book.stock : 0
  return Math.max(qty, legacy)
}

export function getDiscountedPrice(
  book: Pick<Book, "price" | "discount_percentage">
): number {
  const price = Number(book.price) || 0
  const discount = Number(book.discount_percentage) || 0
  if (discount > 0 && discount <= 100) {
    return Math.round(price * (1 - discount / 100) * 100) / 100
  }
  return price
}

export function getOrderTotal(
  order: Pick<Order, "total" | "total_amount">
): number {
  const val = order.total ?? order.total_amount ?? 0
  return Number(val) || 0
}
