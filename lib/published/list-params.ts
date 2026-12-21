export function firstSearchParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}

export function resolvedSongbookId(
  bookId: string,
  collectionIds: readonly string[],
): string {
  return collectionIds.includes(bookId) ? bookId : "";
}

export function publishedListHref(query: string, bookId: string): string {
  const params = new URLSearchParams();
  const trimmed = query.trim();
  if (trimmed) {
    params.set("q", trimmed);
  }
  if (bookId) {
    params.set("book", bookId);
  }
  const search = params.toString();
  return search ? `/?${search}` : "/";
}
