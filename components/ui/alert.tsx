"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative grid w-full items-start gap-x-2 gap-y-0.5 rounded-xl border px-3.5 py-3 text-card-foreground text-sm has-[>svg]:has-data-[slot=alert-action]:grid-cols-[calc(var(--spacing)*5)_1fr_auto] has-[>svg]:grid-cols-[calc(var(--spacing)*5)_1fr] has-data-[slot=alert-action]:grid-cols-[1fr_auto] has-[>svg]:gap-x-2 [&>svg]:size-5",
  {
    defaultVariants: {
      variant: "default",
    },
    variants: {
      variant: {
        default: "bg-muted [&>svg]:text-muted-foreground",
        error:
          "bg-destructive/8 dark:bg-destructive/16 [&>svg]:text-destructive-foreground",
        info: "bg-info/8 dark:bg-info/16 [&>svg]:text-info-foreground",
        success:
          "bg-success/8 dark:bg-success/16 [&>svg]:text-success-foreground",
        warning:
          "bg-warning/8 dark:bg-warning/16 [&>svg]:text-warning-foreground",
      },
    },
  },
);

type AlertVariant = NonNullable<VariantProps<typeof alertVariants>["variant"]>;

function AlertDefaultIcon({
  variant,
}: {
  variant: AlertVariant;
}): React.ReactElement {
  switch (variant) {
    case "default":
    case "info":
      return <Info />;
    case "success":
      return <CircleCheck />;
    case "warning":
      return <TriangleAlert />;
    case "error":
      return <CircleAlert />;
    default: {
      const exhaustive: never = variant;
      return exhaustive;
    }
  }
}

const alertPartNames = new Set([
  "AlertTitle",
  "AlertDescription",
  "AlertAction",
]);

function isAlertPart(child: React.ReactElement): boolean {
  if (
    child.type === AlertTitle ||
    child.type === AlertDescription ||
    child.type === AlertAction
  ) {
    return true;
  }

  if (typeof child.type !== "function") return false;

  const partName =
    "displayName" in child.type && typeof child.type.displayName === "string"
      ? child.type.displayName
      : child.type.name;

  return alertPartNames.has(partName);
}

function hasCustomIcon(children: React.ReactNode): boolean {
  return React.Children.toArray(children).some((child) => {
    if (!React.isValidElement(child)) return false;
    return !isAlertPart(child);
  });
}

export function AlertTitle({
  className,
  ...props
}: React.ComponentProps<"div">): React.ReactElement {
  return (
    <div
      className={cn("font-semibold [svg~&]:col-start-2", className)}
      data-slot="alert-title"
      {...props}
    />
  );
}
AlertTitle.displayName = "AlertTitle";

export function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">): React.ReactElement {
  return (
    <div
      className={cn(
        "flex flex-col gap-2.5 text-muted-foreground [svg~&]:col-start-2",
        className,
      )}
      data-slot="alert-description"
      {...props}
    />
  );
}
AlertDescription.displayName = "AlertDescription";

export function AlertAction({
  className,
  ...props
}: React.ComponentProps<"div">): React.ReactElement {
  return (
    <div
      className={cn(
        "flex gap-1 max-sm:col-start-2 max-sm:mt-2 sm:row-start-1 sm:row-end-3 sm:self-center sm:[[data-slot=alert-description]~&]:col-start-2 sm:[[data-slot=alert-title]~&]:col-start-2 sm:[svg~&]:col-start-2 sm:[svg~[data-slot=alert-description]~&]:col-start-3 sm:[svg~[data-slot=alert-title]~&]:col-start-3",
        className,
      )}
      data-slot="alert-action"
      {...props}
    />
  );
}
AlertAction.displayName = "AlertAction";

export function Alert({
  className,
  variant,
  icon = true,
  children,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof alertVariants> & {
    icon?: boolean;
  }): React.ReactElement {
  const resolvedVariant = variant ?? "default";
  const showDefaultIcon = icon && !hasCustomIcon(children);

  return (
    <div
      className={cn(alertVariants({ variant }), className)}
      data-slot="alert"
      role="alert"
      {...props}
    >
      {showDefaultIcon ? <AlertDefaultIcon variant={resolvedVariant} /> : null}
      {children}
    </div>
  );
}
