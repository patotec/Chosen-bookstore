import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { OrderStatusSelect } from "@/components/admin/order-status-select"
import { createClient } from "@/lib/supabase/server"
import { getOrderTotal } from "@/lib/books"
import type { Order } from "@/types/database"

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data } = await supabase
    .from("orders")
    .select(`
      *,
      profile:profiles(id, email, role, created_at),
      items:order_items(
        id,
        quantity,
        price,
        book:books(id, title, author)
      )
    `)
    .eq("id", id)
    .single()

  if (!data) {
    notFound()
  }

  const order = data as unknown as Order
  const items = order.items || []
  const subtotal = items.reduce(
    (sum, it) => sum + Number(it.price) * it.quantity,
    0
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/admin/orders">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">Back to orders</span>
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              Order #{order.id.slice(0, 8)}
            </h1>
            <p className="text-muted-foreground mt-1">
              Placed on {new Date(order.created_at).toLocaleString()} &bull;{" "}
              {order.profile?.email || order.user_id}
            </p>
          </div>
        </div>
        <OrderStatusSelect orderId={order.id} initialStatus={order.status} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Order Items</CardTitle>
          <CardDescription>{items.length} line item(s)</CardDescription>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="text-muted-foreground">No items found for this order.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead className="hidden sm:table-cell">Author</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Unit Price</TableHead>
                  <TableHead className="text-right">Line Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((it) => (
                  <TableRow key={it.id}>
                    <TableCell className="font-medium">
                      {it.book?.title ?? "-"}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {it.book?.author ?? "-"}
                    </TableCell>
                    <TableCell>{it.quantity}</TableCell>
                    <TableCell>${Number(it.price).toFixed(2)}</TableCell>
                    <TableCell className="text-right">
                      ${(Number(it.price) * it.quantity).toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          <div className="mt-6 flex justify-end">
            <div className="text-right">
              <div className="text-sm text-muted-foreground">Subtotal</div>
              <div className="text-base font-medium text-foreground">
                ${subtotal.toFixed(2)}
              </div>
              <div className="text-sm text-muted-foreground mt-2">Order Total</div>
              <div className="text-xl font-bold text-foreground">
                ${getOrderTotal(order).toFixed(2)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
