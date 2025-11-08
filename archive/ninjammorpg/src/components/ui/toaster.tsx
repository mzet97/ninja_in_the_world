"use client"

import { Toaster as Sonner } from "sonner"

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-slate-800 group-[.toaster]:text-white group-[.toaster]:border-slate-700 group-[.toaster]:shadow-lg",
          description: "group-[.toaster]:text-gray-400",
          actionButton:
            "group-[.toaster]:bg-purple-600 group-[.toaster]:text-white group-[.toaster]:hover:bg-purple-700",
          cancelButton:
            "group-[.toaster]:bg-slate-700 group-[.toaster]:text-white group-[.toaster]:hover:bg-slate-600",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }