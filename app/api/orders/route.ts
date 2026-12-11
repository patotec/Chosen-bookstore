import { NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { getBookStock, getDiscountedPrice } from "@/lib/books"

const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        book_id: z.string().uuid(),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1, "Cart cannot be empty"),
})

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to place an order." },
        { status: 401 }
      )
    }

    const body = await request.json()
    const parsed = checkoutSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid order payload." },
        { status: 400 }
      )
    }

    // Deduplicate items by book_id
    const mergedMap = new Map<string, number>()
    for (const item of parsed.data.items) {
      mergedMap.set(item.book_id, (mergedMap.get(item.book_id) ?? 0) + item.quantity)
    }
    const items = Array.from(mergedMap.entries()).map(([book_id, quantity]) => ({
      book_id,
      quantity,
    }))

    // Prefer atomic DB RPC (checks stock, computes discounted prices, decrements stock)
    const { data: rpcOrderId, error: rpcError } = await supabase.rpc(
      "place_order",
      { p_items: items }
    )

    if (!rpcError && rpcOrderId) {
      return NextResponse.json({ orderId: rpcOrderId }, { status: 201 })
    }

    // If RPC failed for a business rule (e.g. out of stock), return that error directly
    const isMissingRpc =
      rpcError?.code === "PGRST202" ||
      rpcError?.code === "42883" ||
      rpcError?.message?.toLowerCase().includes("could not find the function")

    if (rpcError && !isMissingRpc) {
      return NextResponse.json(
        { error: rpcError.message || "Unable to place order." },
        { status: 400 }
      )
    }

    // Fallback path if scripts/003_security_and_features.sql hasn't been run yet
    const bookIds = items.map((i) => i.book_id)
    const { data: books, error: booksError } = await supabase
      .from("books")
      .select("id, title, price, discount_percentage, stock, stock_quantity")
      .in("id", bookIds)

    if (booksError || !books) {
      return NextResponse.json(
        { error: "Unable to verify book inventory." },
        { status: 500 }
      )
    }

    const bookMap = new Map(books.map((b) => [b.id, b]))
    let total = 0
    const orderItemsPayload: {
      book_id: string
      quantity: number
      price: number
    }[] = []

    for (const item of items) {
      const book = bookMap.get(item.book_id)
      if (!book) {
        return NextResponse.json(
          { error: "One or more books in your cart no longer exist." },
          { status: 400 }
        )
      }
      const available = getBookStock(book)
      if (available < item.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for "${book.title}".` },
          { status: 400 }
        )
      }
      const unitPrice = getDiscountedPrice(book)
      total += unitPrice * item.quantity
      orderItemsPayload.push({
        book_id: book.id,
        quantity: item.quantity,
        price: unitPrice,
      })
    }

    total = Math.round(total * 100) / 100

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: user.id,
        total,
        status: "pending",
      })
      .select("id")
      .single()

    if (orderError || !order) {
      return NextResponse.json(
        { error: orderError?.message || "Failed to create order." },
        { status: 500 }
      )
    }

    const { error: itemsError } = await supabase.from("order_items").insert(
      orderItemsPayload.map((it) => ({
        order_id: order.id,
        book_id: it.book_id,
        quantity: it.quantity,
        price: it.price,
      }))
    )

    if (itemsError) {
      return NextResponse.json(
        { error: itemsError.message || "Failed to save order items." },
        { status: 500 }
      )
    }

    return NextResponse.json({ orderId: order.id }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unexpected error." },
      { status: 500 }
    )
  }
}
