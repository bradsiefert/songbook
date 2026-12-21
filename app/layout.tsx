import type { Metadata, Viewport } from "next";
import { KeyboardShortcuts } from "@/components/song-library/keyboard-shortcuts";
import { ThemeProvider } from "@/components/theme-provider";
import { inter, paperMono, sourceSans } from "@/app/fonts";
import { cn } from "@/lib/utils";
import "./globals.css";

export const metadata: Metadata = {
  title: "Brad's Songbook",
  description: "Browse, edit, transpose, and export chord charts.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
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
        <ThemeProvider>
          <KeyboardShortcuts />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
