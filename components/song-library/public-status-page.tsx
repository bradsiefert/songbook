import { CircleAlert, CircleArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function PublicStatusPage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="public-status-page flex min-h-dvh w-full flex-col items-center justify-center bg-background px-4 py-8">
      <a className="skip-link" href="#main-content">
        Skip to Main Content
      </a>
      <main
        id="main-content"
        tabIndex={-1}
        className="public-status-content flex w-full max-w-md flex-col items-center gap-4 text-center"
      >
        <div
          className="public-status-icon flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive-foreground"
          aria-hidden="true"
        >
          <CircleAlert className="size-7" strokeWidth={2} />
        </div>
        <div className="flex flex-col gap-2">
          <h1
            id="status-heading"
            tabIndex={-1}
            className="text-2xl font-semibold tracking-tight text-foreground"
          >
            {title}
          </h1>
          <p className="text-muted-foreground text-sm leading-relaxed text-pretty sm:text-base">
            {description}
          </p>
        </div>
        <div className="public-status-actions mt-2 flex flex-wrap items-center justify-center gap-2">
          {children}
          <Button
            variant="primary-outline"
            render={<Link href="/" transitionTypes={["nav-back"]} />}
          >
            <CircleArrowLeft />
            Go Home
          </Button>
        </div>
      </main>
    </div>
  );
}
