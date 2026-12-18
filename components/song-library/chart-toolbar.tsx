"use client"

import type { RefObject } from "react"
import { Button } from "@/components/ui/button"
import {
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuPopup,
  MenuTrigger,
} from "@/components/ui/menu"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { KEY_OPTIONS } from "@/lib/chords/keys"
import type { Collection, Song } from "@/lib/library/types"

export function ChartToolbar({
  song,
  collections,
  editing,
  zoom,
  exporting,
  importRef,
  onToggleEdit,
  onAddSection,
  onToggleSongbook,
  onTransposeStep,
  onTransposeToKey,
  onResetKey,
  onZoomChange,
  onExportPdf,
  onExportJson,
  onResetLibrary,
}: {
  song: Song | null
  collections: Collection[]
  editing: boolean
  zoom: number
  exporting: boolean
  importRef: RefObject<HTMLInputElement | null>
  onToggleEdit: () => void
  onAddSection: () => void
  onToggleSongbook: (collectionId: string, included: boolean) => void
  onTransposeStep: (step: number) => void
  onTransposeToKey: (key: string) => void
  onResetKey: () => void
  onZoomChange: (zoom: number) => void
  onExportPdf: () => void
  onExportJson: () => void
  onResetLibrary: () => void
}) {
  const keyItems = song
    ? [
        ...KEY_OPTIONS.map((key) => ({ value: key, label: key })),
        ...((KEY_OPTIONS as readonly string[]).includes(song.key)
          ? []
          : [{ value: song.key, label: song.key }]),
      ]
    : []

  return (
    <div className="flex flex-wrap items-center gap-2 border-b bg-background px-3 py-2">
      {song ? (
        <>
          <Button
            size="sm"
            variant={editing ? "default" : "outline"}
            onClick={onToggleEdit}
          >
            {editing ? "Done" : "Edit"}
          </Button>

          {editing ? (
            <Button size="sm" variant="outline" onClick={onAddSection}>
              Add Section
            </Button>
          ) : null}

          <Menu>
            <MenuTrigger render={<Button size="sm" variant="outline" />}>
              Songbooks
            </MenuTrigger>
            <MenuPopup align="start">
              {collections.length === 0 ? (
                <div className="text-muted-foreground px-2 py-1.5 text-sm">
                  No songbooks yet.
                </div>
              ) : (
                collections.map((collection) => (
                  <MenuCheckboxItem
                    key={collection.id}
                    checked={song.collectionIds.includes(collection.id)}
                    onCheckedChange={(checked) =>
                      onToggleSongbook(collection.id, checked === true)
                    }
                  >
                    {collection.name}
                  </MenuCheckboxItem>
                ))
              )}
            </MenuPopup>
          </Menu>

          <div className="flex items-center gap-1">
            <Button size="sm" variant="outline" onClick={() => onTransposeStep(-1)}>
              -1
            </Button>
            <Button size="sm" variant="outline" onClick={() => onTransposeStep(1)}>
              +1
            </Button>
          </div>

          <Select
            items={keyItems}
            value={song.key}
            onValueChange={(value) => {
              if (typeof value === "string") {
                onTransposeToKey(value)
              }
            }}
          >
            <SelectTrigger size="sm" className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectPopup>
              {keyItems.map((key) => (
                <SelectItem key={key.value} value={key.value}>
                  {key.label}
                </SelectItem>
              ))}
            </SelectPopup>
          </Select>

          <Button size="sm" variant="outline" onClick={onResetKey}>
            Reset to Original Key
          </Button>
        </>
      ) : null}

      <div className="ml-auto flex items-center gap-2">
        {song ? (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                onZoomChange(Math.max(0.5, Number((zoom - 0.1).toFixed(2))))
              }
            >
              Zoom Out
            </Button>
            <Button size="sm" variant="outline" onClick={() => onZoomChange(1)}>
              Fit
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                onZoomChange(Math.min(1.6, Number((zoom + 0.1).toFixed(2))))
              }
            >
              Zoom In
            </Button>
            <Button size="sm" onClick={onExportPdf} loading={exporting}>
              Export PDF
            </Button>
          </>
        ) : null}
        <Menu>
          <MenuTrigger render={<Button size="sm" variant="outline" />}>
            Library
          </MenuTrigger>
          <MenuPopup align="end">
            <MenuItem onClick={onExportJson}>Export JSON</MenuItem>
            <MenuItem onClick={() => importRef.current?.click()}>
              Import JSON
            </MenuItem>
            <MenuItem onClick={onResetLibrary}>Reset to Defaults</MenuItem>
          </MenuPopup>
        </Menu>
      </div>
    </div>
  )
}
