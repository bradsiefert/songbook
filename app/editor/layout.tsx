import { inter, paperMono } from "@/app/chart-fonts";
import { cn } from "@/lib/utils";

export default function EditorLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={cn(inter.variable, paperMono.variable)}>{children}</div>
  );
}
