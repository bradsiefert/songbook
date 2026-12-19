import { Suspense } from "react";
import { EditorLoginForm } from "@/components/song-library/editor-login-form";

export default function EditorLoginPage() {
  return (
    <Suspense>
      <EditorLoginForm />
    </Suspense>
  );
}
