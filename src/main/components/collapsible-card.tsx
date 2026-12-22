"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "cn";
import { Card } from "@/components/ui/card";

/**
 * Card whose body slides open on hover (temporary) or click (pinned).
 * The collapsed body stays out of the accessibility tree and tab order.
 */
export function CollapsibleCard({
  title,
  children,
  defaultOpen = false,
  className,
}: {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [hovered, setHovered] = useState(false);
  const show = open || hovered;

  return (
    <Card
      className={cn("gap-0 border-slate-200 py-0", className)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={show}
        className="flex w-full items-center justify-between border-b bg-slate-50/60 px-5 py-3.5 text-left transition hover:bg-slate-100/70"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">{title}</span>
        <ChevronDown
          className={cn("h-4 w-4 text-slate-500 transition-transform duration-300", show && "rotate-180")}
        />
      </button>
      <div
        inert={!show}
        aria-hidden={!show}
        className={cn(
          "grid transition-all duration-500 ease-out",
          show ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
      >
        <div className="overflow-hidden">
          <div className="px-5 py-4">{children}</div>
        </div>
      </div>
    </Card>
  );
}
