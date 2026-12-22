import localFont from "next/font/local"

export const inter = localFont({
  display: "swap",
  src: [
    {
      path: "../public/fonts/Inter-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../public/fonts/Inter-SemiBold.woff2",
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
      path: "../public/fonts/PaperMono-VF.woff2",
      weight: "100 800",
      style: "normal",
    },
  ],
  variable: "--font-paper-mono",
})
