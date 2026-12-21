"use client";

import { Apple, ChevronDown, Headphones } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Menu,
  MenuLinkItem,
  MenuPopup,
  MenuTrigger,
} from "@/components/ui/menu";
import type { Song } from "@/lib/library/types";
import { safeHttpUrl } from "@/lib/pdf/safe-url";

const LISTEN_LINKS = [
  { key: "youtubeUrl", label: "YouTube" },
  { key: "appleMusicUrl", label: "Apple Music" },
  { key: "spotifyUrl", label: "Spotify" },
] as const;

type ListenLinkKey = (typeof LISTEN_LINKS)[number]["key"];

function YoutubeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.5 31.5 0 0 0 0 12a31.5 31.5 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.5 31.5 0 0 0 24 12a31.5 31.5 0 0 0-.5-5.8zM9.6 15.6V8.4L15.8 12z" />
    </svg>
  );
}

function SpotifyIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.7 0 12 0zm5.5 17.3c-.2.3-.6.4-.9.2-2.5-1.5-5.6-1.9-9.3-1-.4.1-.7-.2-.8-.5-.1-.4.2-.7.5-.8 4-.9 7.5-.5 10.3 1.2.3.2.4.6.2.9zm1.5-3.3c-.3.4-.8.5-1.2.2-2.9-1.8-7.2-2.3-10.6-1.3-.4.1-.9-.1-1-.6-.1-.4.1-.9.6-1 3.9-1.2 8.7-.6 12 1.4.4.2.5.8.2 1.3zm.1-3.4C15.7 8.5 9.9 8.3 6.6 9.3c-.5.2-1.1-.1-1.2-.6-.2-.5.1-1.1.6-1.2 3.8-1.2 10.2-1 14.2 1.4.5.3.6.9.3 1.3-.3.5-.9.6-1.4.4z" />
    </svg>
  );
}

function listenIcon(key: ListenLinkKey): ReactNode {
  switch (key) {
    case "youtubeUrl":
      return <YoutubeIcon />;
    case "appleMusicUrl":
      return <Apple />;
    case "spotifyUrl":
      return <SpotifyIcon />;
    default: {
      const exhaustive: never = key;
      return exhaustive;
    }
  }
}

export function songListenLinks(song: Song) {
  return LISTEN_LINKS.flatMap((item) => {
    const href = safeHttpUrl(song[item.key]);
    return href ? [{ ...item, href }] : [];
  });
}

export function SongListenHeader({ song }: { song: Song }) {
  const links = songListenLinks(song);
  const hasLinks = links.length > 0;

  if (!hasLinks) {
    return (
      <Button size="sm" variant="outline" disabled aria-label="Listen">
        <Headphones />
        Listen
        <ChevronDown />
      </Button>
    );
  }

  return (
    <Menu>
      <MenuTrigger
        render={<Button size="sm" variant="outline" aria-label="Listen" />}
      >
        <Headphones />
        Listen
        <ChevronDown />
      </MenuTrigger>
      <MenuPopup align="end">
        {links.map((item) => (
          <MenuLinkItem
            key={item.key}
            href={item.href}
            target="_blank"
            rel="noreferrer"
          >
            {listenIcon(item.key)}
            {item.label}
          </MenuLinkItem>
        ))}
      </MenuPopup>
    </Menu>
  );
}

export function SongListenLinks({
  song,
  editing = false,
  onChange,
}: {
  song: Song;
  editing?: boolean;
  onChange?: (song: Song) => void;
}) {
  if (editing) {
    return (
      <section className="song-listen-links" aria-label="Listen Links">
        <h2 className="song-listen-links-title">Listen Links</h2>
        <div className="song-listen-links-fields">
          {LISTEN_LINKS.map((item) => (
            <Field key={item.key}>
              <FieldLabel>{item.label}</FieldLabel>
              <Input
                value={song[item.key]}
                placeholder="https://"
                onChange={(event) =>
                  onChange?.({ ...song, [item.key]: event.target.value })
                }
              />
            </Field>
          ))}
        </div>
      </section>
    );
  }

  const links = songListenLinks(song);

  if (links.length === 0) {
    return null;
  }

  return (
    <nav className="song-listen-links" aria-label="Listen Links">
      <h2 className="song-listen-links-title">Listen Links</h2>
      <ul className="song-listen-links-list">
        {links.map((item) => (
          <li key={item.key}>
            <a href={item.href} target="_blank" rel="noreferrer">
              {listenIcon(item.key)}
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
