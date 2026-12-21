const OVERLAY_SELECTOR = [
  "[data-slot='dialog-popup']",
  "[data-slot='alert-dialog-popup']",
  "[data-slot='sheet-popup']",
  "[data-slot='menu-popup']",
  "[data-slot='select-popup']",
].join(", ");

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

function isOpenOverlay(node: Element): boolean {
  if (!(node instanceof HTMLElement)) {
    return false;
  }
  if (node.hasAttribute("hidden") || node.hasAttribute("data-closed")) {
    return false;
  }
  if (node.hasAttribute("data-open")) {
    return true;
  }
  const style = getComputedStyle(node);
  return style.display !== "none" && style.visibility !== "hidden";
}

export function isOverlayOpen(): boolean {
  return [...document.querySelectorAll(OVERLAY_SELECTOR)].some(isOpenOverlay);
}

export function isHelpKey(event: KeyboardEvent): boolean {
  return event.key === "?" || (event.key === "/" && event.shiftKey);
}

export function shouldIgnoreShortcut(
  event: KeyboardEvent,
  options?: { allowOverlay?: boolean },
): boolean {
  if (event.defaultPrevented || event.repeat) {
    return true;
  }
  if (event.metaKey || event.ctrlKey || event.altKey) {
    return true;
  }
  if (isTypingTarget(event.target)) {
    return true;
  }
  if (!options?.allowOverlay && isOverlayOpen()) {
    return true;
  }
  return false;
}
