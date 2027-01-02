import type { Collection } from "@/lib/library/types";

export const FAMILY_SONGBOOK_ID = "family-singalong";
export const POTLUCK_SONGBOOK_ID = "potluck";
export const FAVORITES_COLLECTION_ID = "favorites";
export const UNPUBLISHED_COLLECTION_ID = "unpublished";

export const SEED_COLLECTIONS: Collection[] = [
  { id: FAVORITES_COLLECTION_ID, name: "Favorites" },
  { id: FAMILY_SONGBOOK_ID, name: "Family Songbook" },
  { id: POTLUCK_SONGBOOK_ID, name: "Potluck Songbook" },
];
