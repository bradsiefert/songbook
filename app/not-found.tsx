import type { Metadata } from "next";
import { PublicStatusPage } from "@/components/song-library/public-status-page";

export const metadata: Metadata = {
  title: "Song Not Found · Brad's Songbook",
};

export default function NotFound() {
  return (
    <PublicStatusPage
      title="Song Not Found"
      description="That song is not in the songbook."
    />
  );
}
