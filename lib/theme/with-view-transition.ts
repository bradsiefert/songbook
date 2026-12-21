export function withThemeViewTransition(update: () => void): void {
  if (typeof window === "undefined") {
    update();
    return;
  }

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (
    reducedMotion ||
    typeof document.startViewTransition !== "function"
  ) {
    update();
    return;
  }

  document.startViewTransition(update);
}
