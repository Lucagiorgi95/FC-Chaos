"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4" />
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <OctagonXIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        // Neutre, con l'icona colorata per tipo e l'azione in "volt".
        classNames: {
          toast: "cn-toast !rounded-xl !shadow-[0_16px_48px_-12px_rgb(0_0_0/0.8)]",
          success: "[&_[data-icon]]:text-primary",
          error: "[&_[data-icon]]:text-[#ff7a86]",
          warning: "[&_[data-icon]]:text-amber-300",
          info: "[&_[data-icon]]:text-sky-300",
          actionButton: "!bg-primary !font-semibold !text-primary-foreground",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
