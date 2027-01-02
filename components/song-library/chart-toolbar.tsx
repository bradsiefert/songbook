"use client";

import {
  Check,
  FileBraces,
  FileDown,
  Library,
  PanelLeft,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Upload,
  X,
  Scan,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { SongbookMark } from "@/components/song-library/songbook-mark";
import { SongHomeButton } from "@/components/song-library/song-home-button";
import { SongListenHeader } from "@/components/song-library/song-listen-links";
import { ThemeSelector } from "@/components/song-library/theme-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Group } from "@/components/ui/group";
import {
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuPopup,
  MenuTrigger,
} from "@/components/ui/menu";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  KEY_OPTIONS,
  spellingForPreference,
  type AccidentalPreference,
} from "@/lib/chords/keys";
import { CAPO_OPTIONS } from "@/lib/library/capo";
import { clampCapo } from "@/lib/library/song-defaults";
import type { Collection, Song } from "@/lib/library/types";

export function isAccidentalPreference(
  value: string,
): value is AccidentalPreference {
  return value === "auto" || value === "sharp" || value === "flat";
}

export function autoAccidentalLabel(key: string): string {
  return spellingForPreference("auto", key) === "flat" ? "Auto b" : "Auto #";
}

export function ZoomButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size="icon-sm"
            variant="outline"
            aria-label={label}
            onClick={onClick}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipPopup>{label}</TooltipPopup>
    </Tooltip>
  );
}

export function ChartToolbar({
  song,
  collections,
  editing,
  preference,
  zoom,
  exporting,
  publishing,
  onToggleEdit,
  onCancelEdit,
  onAddSection,
  onOpenLibrary,
  onToggleSongbook,
  onTransposeStep,
  onTransposeToKey,
  onPreferenceChange,
  onResetKey,
  onSaveOriginalKey,
  onCapoChange,
  onZoomChange,
  onExportPdf,
  onExportJson,
  hasUnpublishedChanges,
  canDiscardDraft,
  onDiscardDraft,
  onPublishSong,
  onGoHome,
}: {
  song: Song | null;
  collections: Collection[];
  editing: boolean;
  preference: AccidentalPreference;
  zoom: number;
  exporting: boolean;
  publishing: boolean;
  onToggleEdit: () => void;
  onCancelEdit: () => void;
  onAddSection: () => void;
  onOpenLibrary: () => void;
  onToggleSongbook: (collectionId: string, included: boolean) => void;
  onTransposeStep: (step: number) => void;
  onTransposeToKey: (key: string) => void;
  onPreferenceChange: (preference: AccidentalPreference) => void;
  onResetKey: () => void;
  onSaveOriginalKey: () => void;
  onCapoChange: (capo: number) => void;
  onZoomChange: (zoom: number) => void;
  onExportPdf: () => void;
  onExportJson: () => void;
  hasUnpublishedChanges: boolean;
  canDiscardDraft: boolean;
  onDiscardDraft: () => void;
  onPublishSong: () => void;
  onGoHome: () => void;
}) {
  const keyItems = song
    ? [
        ...KEY_OPTIONS.map((key) => ({ value: key, label: key })),
        ...((KEY_OPTIONS as readonly string[]).includes(song.key)
          ? []
          : [{ value: song.key, label: song.key }]),
      ]
    : [];
  const accidentalItems = song
    ? [
        { value: "auto", label: autoAccidentalLabel(song.key) },
        { value: "sharp", label: "#" },
        { value: "flat", label: "b" },
      ]
    : [];

  return (
    <div
      className={`chart-toolbar border-b bg-background px-3 py-2${editing ? " chart-toolbar-editing" : ""}`}
    >
      <div className="chart-toolbar-brand">
        <Link
          href="/editor"
          className="songbook-home-link"
          aria-label="Brad's Songbook"
          onClick={onGoHome}
        >
          <SongbookMark className="size-5" />
        </Link>
        <div className="chart-toolbar-brand-chrome">
          <SongHomeButton />
          <ThemeSelector />
        </div>
      </div>

      <div className="chart-toolbar-start">
        <Button
          size="sm"
          variant="outline"
          className="library-open-button"
          onClick={onOpenLibrary}
        >
          <PanelLeft />
          Library
        </Button>
        {song ? (
          <div className="chart-toolbar-edit">
            <div className="chart-toolbar-edit-row">
              <Button
                size="sm"
                variant={editing ? "default" : "outline"}
                onClick={onToggleEdit}
                aria-keyshortcuts={editing ? undefined : "e"}
              >
                {editing ? <Check /> : <Pencil />}
                {editing ? "Done" : "Edit Chart"}
              </Button>
              {!editing && hasUnpublishedChanges ? (
                <Badge variant="warning" size="lg">
                  Unpublished
                </Badge>
              ) : null}
              {!editing && canDiscardDraft ? (
                <Button size="sm" variant="outline" onClick={onDiscardDraft}>
                  Discard Draft
                </Button>
              ) : null}
              {editing ? (
                <>
                  <Button size="sm" variant="outline" onClick={onCancelEdit}>
                    <X />
                    Cancel
                  </Button>
                  <Button size="sm" variant="outline" onClick={onAddSection}>
                    <Plus />
                    Add Section
                  </Button>
                  <Menu>
                    <MenuTrigger
                      render={<Button size="sm" variant="outline" />}
                    >
                      <Library />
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
                            className="data-checked:bg-primary/10 data-checked:data-highlighted:bg-primary/16"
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
                </>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      <div className="chart-toolbar-center">
        {song ? (
          <>
            <Select
              items={keyItems}
              value={song.key}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  onTransposeToKey(value);
                }
              }}
            >
              <SelectTrigger size="sm" className="w-[4.5rem] min-w-0 shrink-0">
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

            <Select
              items={accidentalItems}
              value={preference}
              onValueChange={(value) => {
                if (
                  typeof value === "string" &&
                  isAccidentalPreference(value)
                ) {
                  onPreferenceChange(value);
                }
              }}
            >
              <SelectTrigger
                size="sm"
                className="w-[5rem] min-w-0 shrink-0"
                aria-label="Accidentals"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectPopup>
                {accidentalItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectPopup>
            </Select>

            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onTransposeStep(-1)}
                aria-label="Transpose Down"
              >
                -1
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onTransposeStep(1)}
                aria-label="Transpose Up"
              >
                +1
              </Button>
            </div>

            <Select
              items={CAPO_OPTIONS}
              value={String(clampCapo(song.capo))}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  onCapoChange(clampCapo(Number(value)));
                }
              }}
            >
              <SelectTrigger
                size="sm"
                className="w-[6.5rem] min-w-0 shrink-0"
                aria-label="Capo"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectPopup>
                {CAPO_OPTIONS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectPopup>
            </Select>

            <Button size="sm" variant="outline" onClick={onResetKey}>
              <RotateCcw />
              Reset to Original Key
            </Button>
            <Button
              size="sm"
              variant="outline"
              className={editing ? undefined : "chart-toolbar-save-slot"}
              disabled={!editing || song.transposeOffset === 0}
              aria-hidden={!editing}
              tabIndex={editing ? undefined : -1}
              onClick={onSaveOriginalKey}
            >
              <Save />
              Save as Original Key
            </Button>
          </>
        ) : null}
      </div>

      <div className="chart-toolbar-end">
        {song ? (
          <TooltipProvider delay={400}>
            <Group aria-label="Zoom">
              <ZoomButton
                label="Zoom Out"
                onClick={() =>
                  onZoomChange(Math.max(0.5, Number((zoom - 0.1).toFixed(2))))
                }
              >
                <ZoomOut />
              </ZoomButton>
              <ZoomButton label="Fit" onClick={() => onZoomChange(1)}>
                <Scan />
              </ZoomButton>
              <ZoomButton
                label="Zoom In"
                onClick={() =>
                  onZoomChange(Math.min(1.6, Number((zoom + 0.1).toFixed(2))))
                }
              >
                <ZoomIn />
              </ZoomButton>
            </Group>
          </TooltipProvider>
        ) : null}
        {song && !editing ? <SongListenHeader song={song} /> : null}
        <Menu>
          <MenuTrigger
            render={
              <Button
                size="sm"
                variant="outline"
                loading={publishing || exporting}
              />
            }
          >
            <Upload />
            Publish
          </MenuTrigger>
          <MenuPopup align="end">
            <MenuItem disabled={publishing} onClick={onPublishSong}>
              <Upload />
              Publish
            </MenuItem>
            <MenuItem disabled={!song || exporting} onClick={onExportPdf}>
              <FileDown />
              Export PDF
            </MenuItem>
            <MenuItem onClick={onExportJson}>
              <FileBraces />
              Export JSON
            </MenuItem>
          </MenuPopup>
        </Menu>
      </div>
    </div>
  );
}
