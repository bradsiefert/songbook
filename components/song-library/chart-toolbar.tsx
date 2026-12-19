"use client";

import {
  Check,
  Download,
  Library,
  PanelLeft,
  Pencil,
  Plus,
  RotateCcw,
  X,
  Scan,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { ReactNode, RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Group } from "@/components/ui/group";
import {
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuPopup,
  MenuSeparator,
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
import { ThemeSelector } from "@/components/song-library/theme-selector";
import { KEY_OPTIONS } from "@/lib/chords/keys";
import type { Collection, Song } from "@/lib/library/types";

function ZoomButton({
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
  zoom,
  exporting,
  importRef,
  onToggleEdit,
  onCancelEdit,
  onAddSection,
  onOpenLibrary,
  onToggleSongbook,
  onTransposeStep,
  onTransposeToKey,
  onResetKey,
  onZoomChange,
  onExportPdf,
  onExportJson,
  onResetLibrary,
}: {
  song: Song | null;
  collections: Collection[];
  editing: boolean;
  zoom: number;
  exporting: boolean;
  importRef: RefObject<HTMLInputElement | null>;
  onToggleEdit: () => void;
  onCancelEdit: () => void;
  onAddSection: () => void;
  onOpenLibrary: () => void;
  onToggleSongbook: (collectionId: string, included: boolean) => void;
  onTransposeStep: (step: number) => void;
  onTransposeToKey: (key: string) => void;
  onResetKey: () => void;
  onZoomChange: (zoom: number) => void;
  onExportPdf: () => void;
  onExportJson: () => void;
  onResetLibrary: () => void;
}) {
  const keyItems = song
    ? [
        ...KEY_OPTIONS.map((key) => ({ value: key, label: key })),
        ...((KEY_OPTIONS as readonly string[]).includes(song.key)
          ? []
          : [{ value: song.key, label: song.key }]),
      ]
    : [];

  return (
    <div className="chart-toolbar flex min-w-0 flex-wrap items-start gap-2 border-b bg-background px-3 py-2">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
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
          <>
            <Button
              size="sm"
              variant={editing ? "default" : "outline"}
              onClick={onToggleEdit}
            >
              {editing ? <Check /> : <Pencil />}
              {editing ? "Done" : "Edit Chart"}
            </Button>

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
              </>
            ) : null}

            {editing ? null : (
              <>
                <Menu>
                  <MenuTrigger render={<Button size="sm" variant="outline" />}>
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

                <Select
                  items={keyItems}
                  value={song.key}
                  onValueChange={(value) => {
                    if (typeof value === "string") {
                      onTransposeToKey(value);
                    }
                  }}
                >
                  <SelectTrigger size="sm" className="w-[4.5rem] min-w-0">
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

                <Button size="sm" variant="outline" onClick={onResetKey}>
                  <RotateCcw />
                  Reset to Original Key
                </Button>
              </>
            )}
          </>
        ) : null}
      </div>

      <div className="ms-auto flex flex-wrap items-center gap-2">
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
        <ThemeSelector />
        <Menu>
          <MenuTrigger
            render={<Button size="sm" variant="outline" loading={exporting} />}
          >
            <Download />
            Export
          </MenuTrigger>
          <MenuPopup align="end">
            <MenuItem disabled={!song || exporting} onClick={onExportPdf}>
              Export PDF
            </MenuItem>
            <MenuItem onClick={onExportJson}>Export JSON</MenuItem>
            <MenuSeparator />
            <MenuItem onClick={() => importRef.current?.click()}>
              Import JSON
            </MenuItem>
            <MenuItem onClick={onResetLibrary}>Reset to Defaults</MenuItem>
          </MenuPopup>
        </Menu>
      </div>
    </div>
  );
}
