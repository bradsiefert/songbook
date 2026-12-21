import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div
      className="public-song-page flex min-h-dvh flex-col bg-muted/40"
      aria-busy="true"
    >
      <p className="sr-only">Loading chart</p>
      <div className="flex flex-wrap items-center gap-2 border-b bg-background px-3 py-2">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-24" />
        <Skeleton className="ms-auto size-8" />
      </div>
      <div className="grid justify-items-center px-4 py-6">
        <Skeleton className="h-[48rem] w-[min(100%,38.25rem)]" />
      </div>
    </div>
  );
}
