"use client";

import { House } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function SongHomeButton() {
  return (
    <Button
      size="icon-sm"
      variant="outline"
      aria-label="Home"
      render={<Link href="/" transitionTypes={["nav-back"]} />}
    >
      <House />
    </Button>
  );
}
