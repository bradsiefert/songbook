import localFont from "next/font/local"
import { Source_Sans_3 } from "next/font/google"

export const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
})

export const inter = localFont({
  display: "swap",
  src: [
    {
      path: "../public/fonts/Inter-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../public/fonts/Inter-SemiBold.ttf",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-inter",
})

export const paperMono = localFont({
  display: "swap",
  src: [
    {
      path: "../public/fonts/PaperMono-VF.ttf",
      weight: "100 800",
      style: "normal",
    },
  ],
  variable: "--font-paper-mono",
})
