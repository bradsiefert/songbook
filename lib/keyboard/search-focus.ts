export const SEARCH_FOCUS_EVENT = "songbook-focus-search";
export const SEARCH_FOCUS_STORAGE_KEY = "songbook-focus-search";

export function requestSearchFocus(): void {
  window.dispatchEvent(new Event(SEARCH_FOCUS_EVENT));
}

export function markSearchFocusPending(): void {
  sessionStorage.setItem(SEARCH_FOCUS_STORAGE_KEY, "1");
}

export function consumeSearchFocusPending(): boolean {
  if (sessionStorage.getItem(SEARCH_FOCUS_STORAGE_KEY) !== "1") {
    return false;
  }
  sessionStorage.removeItem(SEARCH_FOCUS_STORAGE_KEY);
  return true;
}

export function focusSearchField(input: HTMLInputElement | null): void {
  if (!input) {
    return;
  }
  input.focus();
  input.select();
}
