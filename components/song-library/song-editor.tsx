"use client"

import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { createId } from "@/lib/library/ids"
import type { Collection, Song } from "@/lib/library/types"

export function SongEditor({
  song,
  collections,
  onChange,
}: {
  song: Song
  collections: Collection[]
  onChange: (song: Song) => void
}) {
  const update = (patch: Partial<Song>) => {
    onChange({ ...song, ...patch })
  }

  const updateSection = (
    sectionId: string,
    patch: Partial<Song["sections"][number]>,
  ) => {
    onChange({
      ...song,
      sections: song.sections.map((section) =>
        section.id === sectionId ? { ...section, ...patch } : section,
      ),
    })
  }

  const moveSection = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= song.sections.length) {
      return
    }
    const sections = [...song.sections]
    const [moved] = sections.splice(index, 1)
    sections.splice(nextIndex, 0, moved)
    onChange({ ...song, sections })
  }

  return (
    <div className="flex flex-col gap-6 p-4">
      <section className="grid gap-3 md:grid-cols-2">
        <Field>
          <FieldLabel>Title</FieldLabel>
          <Input
            value={song.title}
            onChange={(event) => update({ title: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>Artist / Songwriter</FieldLabel>
          <Input
            value={song.artist}
            onChange={(event) => update({ artist: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>Collection / Folder</FieldLabel>
          <Select
            items={collections.map((collection) => ({
              value: collection.id,
              label: collection.name,
            }))}
            value={song.collectionId}
            onValueChange={(value) => {
              if (typeof value === "string") {
                update({ collectionId: value })
              }
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectPopup>
              {collections.map((collection) => (
                <SelectItem key={collection.id} value={collection.id}>
                  {collection.name}
                </SelectItem>
              ))}
            </SelectPopup>
          </Select>
        </Field>
        <Field>
          <FieldLabel>Key</FieldLabel>
          <Input
            value={song.key}
            onChange={(event) => update({ key: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>Time Signature</FieldLabel>
          <Input
            value={song.timeSignature}
            onChange={(event) => update({ timeSignature: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>BPM</FieldLabel>
          <Input
            value={song.bpm}
            onChange={(event) => update({ bpm: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>Source Label</FieldLabel>
          <Input
            value={song.sourceLabel}
            onChange={(event) => update({ sourceLabel: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>Source URL</FieldLabel>
          <Input
            value={song.sourceUrl}
            onChange={(event) => update({ sourceUrl: event.target.value })}
            placeholder="https://example.com/chart"
          />
        </Field>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium">Sections</h2>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              onChange({
                ...song,
                sections: [
                  ...song.sections,
                  {
                    id: createId("section"),
                    label: "[Verse]",
                    lines: [""],
                  },
                ],
              })
            }
          >
            Add Section
          </Button>
        </div>

        {song.sections.map((section, index) => (
          <div key={section.id} className="rounded-xl border p-3">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Input
                value={section.label}
                onChange={(event) =>
                  updateSection(section.id, { label: event.target.value })
                }
                aria-label="Section Label"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => moveSection(index, -1)}
              >
                Move Up
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => moveSection(index, 1)}
              >
                Move Down
              </Button>
              <Button
                size="sm"
                variant="destructive-outline"
                onClick={() =>
                  onChange({
                    ...song,
                    sections: song.sections.filter(
                      (item) => item.id !== section.id,
                    ),
                  })
                }
              >
                Remove Section
              </Button>
            </div>
            <Textarea
              className="chart-page-editor"
              value={section.lines.join("\n")}
              onChange={(event) =>
                updateSection(section.id, {
                  lines: event.target.value.split("\n"),
                })
              }
              spellCheck={false}
            />
          </div>
        ))}
      </section>
    </div>
  )
}
