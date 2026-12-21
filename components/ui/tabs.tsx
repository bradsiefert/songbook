"use client";

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import * as React from "react";
import { cn } from "@/lib/utils";

export type TabsVariant =
  | "primary-solid"
  | "primary-outline"
  | "neutral-solid"
  | "neutral-outline"
  | "underline";

export type TabsSize = "sm" | "default" | "lg";

const TabsVariantContext = React.createContext<TabsVariant>("primary-solid");
const TabsSizeContext = React.createContext<TabsSize>("default");

function tabSizeClassName(size: TabsSize): string {
  switch (size) {
    case "sm":
      return "h-8 px-[calc(--spacing(2)-1px)] sm:h-7";
    case "default":
      return "h-9 px-[calc(--spacing(2.5)-1px)] sm:h-8";
    case "lg":
      return "h-10 px-[calc(--spacing(3)-1px)] sm:h-9";
    default: {
      const exhaustive: never = size;
      return exhaustive;
    }
  }
}

function listClassName(variant: TabsVariant): string {
  switch (variant) {
    case "primary-solid":
    case "primary-outline":
    case "neutral-solid":
    case "neutral-outline":
      return "rounded-lg border border-input bg-background text-foreground dark:border-white/16";
    case "underline":
      return "gap-x-0.5 data-[orientation=vertical]:px-1 data-[orientation=horizontal]:py-1 *:data-[slot=tabs-tab]:hover:bg-accent";
    default: {
      const exhaustive: never = variant;
      return exhaustive;
    }
  }
}

function indicatorPositionClassName(variant: TabsVariant): string {
  switch (variant) {
    case "primary-solid":
    case "primary-outline":
    case "neutral-solid":
    case "neutral-outline":
      return "absolute top-0 left-0 h-[calc(var(--active-tab-height)+2px)] w-[calc(var(--active-tab-width)+2px)] translate-x-[calc(var(--active-tab-left)-1px)] translate-y-[calc(var(--active-tab-top)-1px)] transition-[width,translate] duration-200 ease-in-out";
    case "underline":
      return "absolute bottom-0 left-0 h-(--active-tab-height) w-(--active-tab-width) translate-x-(--active-tab-left) -translate-y-(--active-tab-bottom) transition-[width,translate] duration-200 ease-in-out";
    default: {
      const exhaustive: never = variant;
      return exhaustive;
    }
  }
}

function indicatorClassName(variant: TabsVariant): string {
  switch (variant) {
    case "primary-solid":
      return "-z-1 rounded-lg bg-primary forced-colors:bg-[Highlight]";
    case "primary-outline":
      return "-z-1 rounded-lg border border-primary-outline-border bg-primary/12 dark:bg-primary/20 forced-colors:border-[Highlight] forced-colors:bg-[Canvas]";
    case "neutral-solid":
      return "-z-1 rounded-lg bg-neutral-600 forced-colors:bg-[Highlight]";
    case "neutral-outline":
      return "-z-1 rounded-lg border border-neutral-600 bg-foreground/12 dark:border-neutral-600 dark:bg-foreground/16 forced-colors:border-[Highlight] forced-colors:bg-[Canvas]";
    case "underline":
      return "z-10 bg-primary data-[orientation=horizontal]:h-0.5 data-[orientation=vertical]:w-0.5 data-[orientation=vertical]:-translate-x-px data-[orientation=horizontal]:translate-y-px";
    default: {
      const exhaustive: never = variant;
      return exhaustive;
    }
  }
}

function tabClassName(variant: TabsVariant): string {
  switch (variant) {
    case "primary-solid":
      return "rounded-lg hover:text-foreground data-active:text-primary-foreground data-active:hover:text-primary-foreground";
    case "primary-outline":
      return "rounded-lg font-semibold text-foreground hover:text-foreground data-active:text-primary-outline-foreground data-active:hover:text-primary-outline-foreground";
    case "neutral-solid":
      return "rounded-lg hover:text-foreground data-active:text-white data-active:hover:text-white";
    case "neutral-outline":
      return "rounded-lg font-semibold text-foreground hover:text-foreground data-active:text-foreground data-active:hover:text-foreground";
    case "underline":
      return "";
    default: {
      const exhaustive: never = variant;
      return exhaustive;
    }
  }
}

export function Tabs({
  className,
  ...props
}: TabsPrimitive.Root.Props): React.ReactElement {
  return (
    <TabsPrimitive.Root
      className={cn(
        "flex flex-col gap-2 data-[orientation=vertical]:flex-row",
        className,
      )}
      data-slot="tabs"
      {...props}
    />
  );
}

export function TabsList({
  variant = "primary-solid",
  size = "default",
  className,
  children,
  ...props
}: TabsPrimitive.List.Props & {
  size?: TabsSize;
  variant?: TabsVariant;
}): React.ReactElement {
  return (
    <TabsVariantContext.Provider value={variant}>
      <TabsSizeContext.Provider value={size}>
        <TabsPrimitive.List
          className={cn(
            "relative z-0 flex w-fit items-center justify-center text-muted-foreground",
            "data-[orientation=vertical]:flex-col",
            listClassName(variant),
            className,
          )}
          data-size={size}
          data-slot="tabs-list"
          data-variant={variant}
          {...props}
        >
          {children}
          <TabsPrimitive.Indicator
            className={cn(
              indicatorPositionClassName(variant),
              indicatorClassName(variant),
            )}
            data-slot="tab-indicator"
          />
        </TabsPrimitive.List>
      </TabsSizeContext.Provider>
    </TabsVariantContext.Provider>
  );
}

export function TabsTab({
  className,
  size,
  ...props
}: TabsPrimitive.Tab.Props & {
  size?: TabsSize;
}): React.ReactElement {
  const variant = React.useContext(TabsVariantContext);
  const contextSize = React.useContext(TabsSizeContext);
  const resolvedSize = size ?? contextSize;

  return (
    <TabsPrimitive.Tab
      className={cn(
        "relative flex shrink-0 grow cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-transparent font-medium text-base outline-none transition-[color,background-color,box-shadow] hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring data-disabled:pointer-events-none data-[orientation=vertical]:w-full data-[orientation=vertical]:justify-start data-active:text-foreground data-disabled:opacity-64 sm:text-sm [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 [&_svg]:shrink-0",
        tabSizeClassName(resolvedSize),
        tabClassName(variant),
        className,
      )}
      data-size={resolvedSize}
      data-slot="tabs-tab"
      {...props}
    />
  );
}

export function TabsPanel({
  className,
  ...props
}: TabsPrimitive.Panel.Props): React.ReactElement {
  return (
    <TabsPrimitive.Panel
      className={cn("flex-1 outline-none", className)}
      data-slot="tabs-content"
      {...props}
    />
  );
}

export { TabsPrimitive, TabsTab as TabsTrigger, TabsPanel as TabsContent };
