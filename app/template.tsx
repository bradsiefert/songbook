import { ViewTransition } from "react";

const navTransition = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "none",
} as const;

export default function Template({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ViewTransition
      default="none"
      enter={navTransition}
      exit={navTransition}
    >
      {children}
    </ViewTransition>
  );
}
