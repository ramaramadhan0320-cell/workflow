"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
}

export function StatusSelect({
  value,
  options,
  onChange,
}: {
  value: string;
  options: SelectOption[];
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function handleScrollOrResize() {
      setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, []);

  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      // Fixed positioning escapes overflow containers (e.g. a scrollable table),
      // and flips above the trigger when there is no room below.
      const estimatedHeight = options.length * 30 + 8;
      const flipUp = rect.bottom + estimatedHeight > window.innerHeight;
      setMenuPos({
        top: flipUp ? Math.max(4, rect.top - estimatedHeight - 4) : rect.bottom + 4,
        left: Math.min(rect.left, Math.max(4, window.innerWidth - 180)),
      });
    }
    setOpen(true);
  }

  const current = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={ref} className="relative inline-block min-w-[145px]">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        className="flex h-8 w-full items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
      >
        <span>{current?.label ?? value}</span>
        <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && menuPos && (
        <div
          className="fixed z-50 w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
          style={{ top: menuPos.top, left: menuPos.left }}
        >
          {options.map((o) => {
            const active = o.value === value;
            return (
              <button
                key={o.value}
                type="button"
                onClick={() => {
                  setOpen(false);
                  if (!active) onChange(o.value);
                }}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition ${
                  active ? "bg-slate-900 font-medium text-white" : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span>{o.label}</span>
                {active && <Check className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
