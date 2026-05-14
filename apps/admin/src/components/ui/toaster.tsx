"use client"

import React, { useState, useEffect } from "react"
import { Cross2Icon } from "@radix-ui/react-icons"

// A simple standalone toaster that doesn't depend on missing hook/context files.
// For production, you could replace this with react-hot-toast or sonner.

export interface ToastProps {
  id: string
  title?: string
  description?: string
  action?: React.ReactNode
  variant?: "default" | "destructive"
}

// Global emitter for simple toast
type ToastListener = (toast: ToastProps) => void
const listeners = new Set<ToastListener>()

export const toast = (props: Omit<ToastProps, "id">) => {
  const id = Math.random().toString(36).substring(2, 9)
  const newToast = { ...props, id }
  listeners.forEach((listener) => listener(newToast))
}

export function Toaster() {
  const [toasts, setToasts] = useState<ToastProps[]>([])

  useEffect(() => {
    const handleAdd = (toast: ToastProps) => {
      setToasts((prev) => [...prev, toast])
      // Auto-dismiss after 3 seconds
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id))
      }, 3000)
    }
    listeners.add(handleAdd)
    return () => {
      listeners.delete(handleAdd)
    }
  }, [])

  return (
    <div className="fixed top-0 z-[100] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px]">
      {toasts.map(({ id, title, description, action, variant }) => (
        <div
          key={id}
          className={`group pointer-events-auto relative flex w-full items-center justify-between space-x-2 overflow-hidden rounded-md border p-4 pr-6 shadow-lg transition-all data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)] data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=move]:transition-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[swipe=end]:animate-out data-[state=closed]:fade-out-80 data-[state=closed]:slide-out-to-right-full data-[state=open]:slide-in-from-top-full data-[state=open]:sm:slide-in-from-bottom-full mt-4 ${
            variant === "destructive"
              ? "destructive group border-red-500 bg-red-600 text-white"
              : "border-zinc-800 bg-zinc-950 text-zinc-50"
          }`}
        >
          <div className="grid gap-1">
            {title && <div className="text-sm font-semibold">{title}</div>}
            {description && (
              <div className="text-sm opacity-90">{description}</div>
            )}
          </div>
          {action}
          <button
            onClick={() => setToasts((prev) => prev.filter((t) => t.id !== id))}
            className="absolute right-1 top-1 rounded-md p-1 text-zinc-50/50 opacity-0 transition-opacity hover:text-zinc-50 focus:opacity-100 focus:outline-none focus:ring-1 group-hover:opacity-100"
          >
            <Cross2Icon className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
