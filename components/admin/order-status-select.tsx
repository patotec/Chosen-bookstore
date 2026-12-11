"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import type { OrderStatus } from "@/types/database"

const STATUSES: { value: OrderStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
]

export function OrderStatusSelect({
  orderId,
  initialStatus,
}: {
  orderId: string
  initialStatus: OrderStatus
}) {
  const router = useRouter()
  const [status, setStatus] = useState<OrderStatus>(initialStatus)
  const [isUpdating, setIsUpdating] = useState(false)

  const handleChange = async (nextStatus: OrderStatus) => {
    const prev = status
    setStatus(nextStatus)
    setIsUpdating(true)

    try {
      const supabase = createClient()
      const { error } = await supabase
        .from("orders")
        .update({ status: nextStatus })
        .eq("id", orderId)

      if (error) throw error
      toast.success(`Order #${orderId.slice(0, 8)} marked as ${nextStatus}`)
      router.refresh()
    } catch (err) {
      setStatus(prev)
      toast.error(
        err instanceof Error ? err.message : "Failed to update order status"
      )
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <Select
      value={status}
      onValueChange={(v) => handleChange(v as OrderStatus)}
      disabled={isUpdating}
    >
      <SelectTrigger className="w-[140px] h-8 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {STATUSES.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
