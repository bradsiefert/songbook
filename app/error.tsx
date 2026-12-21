"use client";

import { useEffect } from "react";
import { PublicStatusPage } from "@/components/song-library/public-status-page";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PublicStatusPage
      title="Could Not Load"
      description="This page could not load."
    >
      <Button onClick={() => unstable_retry()}>Try Again</Button>
    </PublicStatusPage>
  );
}
