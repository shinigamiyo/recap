// Adapted from the Fanfold component catalog, Recap edition.
"use client";
import { useState } from "react";
import { Sun, Moon } from "lucide-react";
export default function GlassSwitch({
  checked,
  defaultChecked = true,
  onChange,
  label = "Daylight",
  bare = false,
}: {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (on: boolean) => void;
  label?: string;
  bare?: boolean;
}) {
  const [local, set] = useState(defaultChecked);
  const on = checked ?? local;
  return (
    <div
      className={"fm fm-scene fm-toggle-view" + (bare ? " fm-bare" : "")}
      data-on={on}
    >
      {!bare && (
        <div className="fm-photo" aria-hidden="true" data-spot="dunes" />
      )}
      <button
        type="button"
        className="fm-liquid fm-toggle"
        role="switch"
        aria-label={label}
        aria-checked={on}
        onClick={() => {
          set(!on);
          onChange?.(!on);
        }}
      >
        <span className="fm-toggle-core">
          <Sun />
          <Moon />
        </span>
        <span className="fm-toggle-thumb" aria-hidden="true">
          <i />
        </span>
      </button>
    </div>
  );
}
