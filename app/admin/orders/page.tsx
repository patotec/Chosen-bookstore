import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { OrderStatusSelect } from "@/components/admin/order-status-select"
import { createClient } from "@/lib/supabase/server"
import { getOrderTotal } from "@/lib/books"
import type { Order } from "@/types/database"

async function getOrders(): Promise<Order[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("orders")
    .select(`
      *,
      profile:profiles(id, email, role, created_at)
    `)
    .order("created_at", { ascending: false })
  return (data as unknown as Order[]) || []
}

export default async function AdminOrdersPage() {
  const orders = await getOrders()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Orders</h1>
        <p className="text-muted-foreground mt-1">
          Manage customer orders and update fulfillment status
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Orders</CardTitle>
          <CardDescription>{orders.length} orders total</CardDescription>
        </CardHeader>
        <CardContent>
          {orders.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">
                      Order ID
                    </th>
                    <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground hidden md:table-cell">
                      Customer
                    </th>
                    <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground hidden sm:table-cell">
                      Date
                    </th>
                    <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">
                      Status
                    </th>
                    <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground">
                      Total
                    </th>
                    <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-border last:border-0"
                    >
                      <td className="py-3 px-2">
                        <p className="font-medium text-foreground font-mono text-sm">
                          #{order.id.slice(0, 8)}
                        </p>
                      </td>
                      <td className="py-3 px-2 hidden md:table-cell text-sm text-muted-foreground">
                        {order.profile?.email || order.user_id.slice(0, 8)}
                      </td>
                      <td className="py-3 px-2 hidden sm:table-cell text-muted-foreground text-sm">
                        {new Date(order.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-2">
                        <OrderStatusSelect
                          orderId={order.id}
                          initialStatus={order.status}
                        />
                      </td>
                      <td className="py-3 px-2 text-right font-medium text-foreground">
                        ${getOrderTotal(order).toFixed(2)}
                      </td>
                      <td className="py-3 px-2 text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/admin/orders/${order.id}`}>View</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No orders yet</p>
              <p className="text-sm text-muted-foreground mt-2">
                Orders will appear here when customers make purchases.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
