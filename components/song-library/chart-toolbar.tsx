"use client"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { KEY_OPTIONS, type AccidentalPreference } from "@/lib/chords/keys"
import type { Song } from "@/lib/library/types"

export function ChartToolbar({
  song,
  editing,
  preference,
  zoom,
  exporting,
  onToggleEdit,
  onTransposeStep,
  onTransposeToKey,
  onPreferenceChange,
  onResetKey,
  onZoomChange,
  onExportPdf,
}: {
  song: Song
  editing: boolean
  preference: AccidentalPreference
  zoom: number
  exporting: boolean
  onToggleEdit: () => void
  onTransposeStep: (step: number) => void
  onTransposeToKey: (key: string) => void
  onPreferenceChange: (preference: AccidentalPreference) => void
  onResetKey: () => void
  onZoomChange: (zoom: number) => void
  onExportPdf: () => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b bg-background px-3 py-2">
      <Button size="sm" variant={editing ? "default" : "outline"} onClick={onToggleEdit}>
        {editing ? "Done" : "Edit"}
      </Button>

      <div className="flex items-center gap-1">
        <Button size="sm" variant="outline" onClick={() => onTransposeStep(-1)}>
          -1
        </Button>
        <Button size="sm" variant="outline" onClick={() => onTransposeStep(1)}>
          +1
        </Button>
      </div>

      <Select
        items={KEY_OPTIONS.map((key) => ({ value: key, label: key }))}
        value={song.key}
        onValueChange={(value) => {
          if (typeof value === "string") {
            onTransposeToKey(value)
          }
        }}
      >
        <SelectTrigger size="sm" className="w-28">
          <SelectValue />
        </SelectTrigger>
        <SelectPopup>
          {KEY_OPTIONS.map((key) => (
            <SelectItem key={key} value={key}>
              {key}
            </SelectItem>
          ))}
        </SelectPopup>
      </Select>

      <ToggleGroup
        value={[preference]}
        onValueChange={(value) => {
          const next = value[0]
          if (next === "auto" || next === "sharp" || next === "flat") {
            onPreferenceChange(next)
          }
        }}
      >
        <ToggleGroupItem value="auto" size="sm">
          Auto
        </ToggleGroupItem>
        <ToggleGroupItem value="sharp" size="sm">
          Sharp
        </ToggleGroupItem>
        <ToggleGroupItem value="flat" size="sm">
          Flat
        </ToggleGroupItem>
      </ToggleGroup>

      <Button size="sm" variant="outline" onClick={onResetKey}>
        Reset to Original Key
      </Button>

      <div className="ml-auto flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onZoomChange(Math.max(0.5, Number((zoom - 0.1).toFixed(2))))}
        >
          Zoom Out
        </Button>
        <Button size="sm" variant="outline" onClick={() => onZoomChange(1)}>
          Fit
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onZoomChange(Math.min(1.6, Number((zoom + 0.1).toFixed(2))))}
        >
          Zoom In
        </Button>
        <Button size="sm" onClick={onExportPdf} loading={exporting}>
          Export PDF
        </Button>
      </div>
    </div>
  )
}
