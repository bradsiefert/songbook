"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function EditorLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-4 px-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        try {
          const response = await fetch("/api/editor/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password }),
          });
          const payload: unknown = await response.json();
          if (!response.ok) {
            const message =
              payload &&
              typeof payload === "object" &&
              "error" in payload &&
              typeof payload.error === "string"
                ? payload.error
                : "Could not open the editor.";
            throw new Error(message);
          }
          const next = searchParams.get("next");
          router.replace(next && next.startsWith("/editor") ? next : "/editor");
          router.refresh();
        } catch (caught) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Could not open the editor.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <h1 className="text-xl font-medium">Editor</h1>
      <p className="text-muted-foreground text-sm">
        Enter the editor password to change charts and keys.
      </p>
      <Field>
        <FieldLabel>Password</FieldLabel>
        <Input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
        />
      </Field>
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      <Button type="submit" loading={busy}>
        Open Editor
      </Button>
    </form>
  );
}
