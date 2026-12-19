"use client";

import Link from "next/link";
import { useState } from "react";
import { ChartDocument } from "@/components/song-library/chart-document";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTab } from "@/components/ui/tabs";
import type { Song } from "@/lib/library/types";

export function PublicSongPage({ song }: { song: Song }) {
  const [view, setView] = useState<"chart" | "lyrics">("chart");

  return (
    <div className="public-song-page flex min-h-dvh flex-col bg-muted/40">
      <div className="flex flex-wrap items-center gap-2 border-b bg-background px-3 py-2">
        <Button size="sm" variant="outline" render={<Link href="/" />}>
          Songbook
        </Button>
        <Tabs
          value={view}
          onValueChange={(value) => {
            if (value === "chart" || value === "lyrics") {
              setView(value);
            }
          }}
        >
          <TabsList>
            <TabsTab value="chart">Chart</TabsTab>
            <TabsTab value="lyrics">Lyrics</TabsTab>
          </TabsList>
        </Tabs>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <ChartDocument song={song} zoom={1} lyricsOnly={view === "lyrics"} />
      </div>
    </div>
  );
}
