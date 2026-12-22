import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="public-songbook" aria-busy="true">
      <p className="sr-only">Loading songs</p>
      <div className="public-songbook-header">
        <Skeleton className="h-7 w-36" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="size-9 sm:size-8" />
      </div>
      <div className="public-songbook-body">
        <div className="public-songbook-nav">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="public-songbook-main">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
}
