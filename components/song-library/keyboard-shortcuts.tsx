"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { isHelpKey, shouldIgnoreShortcut } from "@/lib/keyboard/guards";
import {
  shortcutPageFromPath,
  shortcutsForPage,
} from "@/lib/keyboard/shortcuts";

export function KeyboardShortcuts() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const shortcuts = shortcutsForPage(shortcutPageFromPath(pathname));

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isHelpKey(event)) {
        return;
      }
      if (shouldIgnoreShortcut(event, { allowOverlay: open })) {
        return;
      }
      event.preventDefault();
      setOpen((current) => !current);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
          <DialogDescription>
            These keys work on this page. They stay off while you type.
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <ul className="keyboard-shortcuts-list">
            {shortcuts.map((shortcut) => (
              <li
                key={`${shortcut.label}-${shortcut.keys.join("-")}`}
                className="keyboard-shortcuts-row"
              >
                <span>{shortcut.label}</span>
                <KbdGroup>
                  {shortcut.keys.map((key) => (
                    <Kbd key={key}>{key}</Kbd>
                  ))}
                </KbdGroup>
              </li>
            ))}
          </ul>
        </DialogPanel>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
