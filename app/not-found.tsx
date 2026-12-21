import type { Metadata } from "next";
import { PublicStatusPage } from "@/components/song-library/public-status-page";

export const metadata: Metadata = {
  title: "Page Not Found · Brad's Songbook",
};

export default function NotFound() {
  return (
    <PublicStatusPage
      title="Page Not Found"
      description="We can't find the page you requested. It may have moved, or you don't have permission to view it."
    />
  );
}
