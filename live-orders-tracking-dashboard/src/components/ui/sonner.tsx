"use client"

import { Toaster as Sonner, ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      toastOptions={{
        style: {
          background: "#2C2C2E",
          border: "1px solid rgba(255, 248, 225, 0.1)",
          color: "#FFF8E1",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }