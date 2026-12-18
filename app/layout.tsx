import type { Metadata } from "next"
import { ThemeProvider } from "@/components/theme-provider"
import { inter, paperMono, sourceSans } from "@/app/fonts"
import { cn } from "@/lib/utils"
import "./globals.css"

export const metadata: Metadata = {
  title: "Brad OS Song Library",
  description: "Browse, edit, transpose, and export chord charts.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        "font-sans",
        sourceSans.variable,
        inter.variable,
        paperMono.variable,
      )}
    >
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
