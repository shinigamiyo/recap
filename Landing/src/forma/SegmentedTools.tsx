// Adapted from the Fanfold component catalog, Recap edition.
"use client";
import { useState, useRef } from "react";
import {
  List,
  LayoutGrid,
  CalendarDays,
  Monitor,
  Smartphone,
  Columns2,
  type LucideIcon,
} from "lucide-react";
const symbols = {
  list: List,
  grid: LayoutGrid,
  calendar: CalendarDays,
  desktop: Monitor,
  mobile: Smartphone,
  split: Columns2,
};
type Choice = {
  id: string;
  label: string;
  icon: keyof typeof symbols | LucideIcon;
};
const defaults: Choice[] = [
  { id: "list", label: "List", icon: "list" },
  { id: "grid", label: "Grid", icon: "grid" },
  { id: "calendar", label: "Calendar", icon: "calendar" },
];
export default function SegmentedTools({
  options = defaults,
  label = "View",
  iconOnly = false,
  value,
  defaultValue,
  onChange,
}: {
  options?: Choice[];
  label?: string;
  iconOnly?: boolean;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
}) {
  const [local, set] = useState(defaultValue);
  const chosen = options.find((o) => o.id === (value ?? local)) ?? (value === undefined ? options[0] : undefined);
  const group = useRef<HTMLDivElement>(null);
  function select(id: string) {
    if (value === undefined) set(id);
    if (id !== chosen?.id) onChange?.(id);
  }
  return (
    <div className="fu fbt-tools">
      {options.length ? (
        <div
          className="fbt-strip"
          ref={group}
          role="radiogroup"
          aria-label={label}
        >
          {options.map(({ id, label, icon }, i) => {
            const Icon = typeof icon === "string" ? symbols[icon] : icon;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                disabled={value !== undefined && !onChange}
                aria-label={label}
                title={label}
                aria-checked={id === chosen?.id}
                tabIndex={id === (chosen ?? options[0]).id ? 0 : -1}
                onClick={() => select(id)}
                onKeyDown={(e) => {
                  const dir =
                    e.key === "ArrowLeft" || e.key === "ArrowUp"
                      ? -1
                      : e.key === "ArrowRight" || e.key === "ArrowDown"
                        ? 1
                        : 0;
                  if (!dir && e.key !== "Home" && e.key !== "End") return;
                  e.preventDefault();
                  const index = dir
                    ? (i + dir + options.length) % options.length
                    : e.key === "Home"
                      ? 0
                      : options.length - 1;
                  group.current?.querySelectorAll("button")[index]?.focus();
                  select(options[index].id);
                }}
              >
                <Icon aria-hidden="true" />
                {!iconOnly && <span>{label}</span>}
              </button>
            );
          })}
        </div>
      ) : (
        <small>Нет разделов</small>
      )}
    </div>
  );
}
