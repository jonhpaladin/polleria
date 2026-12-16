import { useEffect, useRef, useState } from "react";

import {
  adjustGrams,
  assertGrams,
  formatKgInput,
  GRAM_STEP,
  MAX_GRAMS,
  MIN_GRAMS,
  parseKgInput,
  WEIGHT_SHORTCUTS,
} from "@/lib/weight";
import type { Grams } from "@/types/sale";

interface WeightControlsProps {
  grams: Grams;
  onChange: (grams: Grams) => void;
  onValidityChange?: (valid: boolean) => void;
}

/** Peso editable en kilos; el estado siempre guarda gramos enteros. */
export function WeightControls({
  grams,
  onChange,
  onValidityChange,
}: WeightControlsProps) {
  const [draft, setDraft] = useState(() => formatKgInput(grams));
  const [error, setError] = useState<string | null>(null);
  const focusedRef = useRef(false);
  const parsed = parseKgInput(draft);
  const valid = parsed !== null;

  useEffect(() => {
    // Mientras se escribe no se reescribe el borrador; los atajos externos sí lo actualizan.
    if (!focusedRef.current) {
      setDraft(formatKgInput(grams));
      setError(null);
    }
  }, [grams]);

  useEffect(() => {
    onValidityChange?.(valid);
  }, [onValidityChange, valid]);

  function changeBy(delta: -1 | 1) {
    const next = grams + delta * GRAM_STEP;
    if (next >= MIN_GRAMS && next <= MAX_GRAMS) onChange(adjustGrams(grams, delta));
  }

  function handleDraftChange(value: string) {
    setDraft(value);
    setError(null);
    const next = parseKgInput(value);
    if (next !== null && next !== grams) onChange(next);
  }

  function handleBlur() {
    focusedRef.current = false;
    if (parsed === null) {
      setError("Escribe un peso entre 0.001 y 20.000 kg, por ejemplo 1.050.");
      return;
    }
    setError(null);
    setDraft(formatKgInput(parsed));
    if (parsed !== grams) onChange(parsed);
  }

  return (
    <div className="mt-3 space-y-2">
      <label className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-stone-300 bg-white px-3 focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600">
        <span className="sr-only">Peso en kilos</span>
        <input
          value={draft}
          onChange={(event) => handleDraftChange(event.target.value)}
          onFocus={() => {
            focusedRef.current = true;
          }}
          onBlur={handleBlur}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
          inputMode="decimal"
          autoComplete="off"
          placeholder="1.000"
          aria-invalid={error ? true : undefined}
          className="min-h-12 w-28 bg-transparent text-lg font-bold tabular-nums text-stone-900 focus:outline-none"
        />
        <span aria-hidden="true" className="text-sm font-semibold text-stone-500">
          kg
        </span>
      </label>
      {error ? (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {WEIGHT_SHORTCUTS.map((shortcut) => (
          <button
            key={shortcut}
            type="button"
            aria-pressed={grams === shortcut}
            onClick={() => onChange(assertGrams(shortcut))}
            className={`min-h-12 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${grams === shortcut ? "border-brand-600 bg-brand-50 text-brand-700" : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"}`}
          >
            {formatKgInput(assertGrams(shortcut))} kg
          </button>
        ))}
        <button
          type="button"
          aria-label="Disminuir 250 gramos"
          disabled={grams - GRAM_STEP < MIN_GRAMS}
          onClick={() => changeBy(-1)}
          className="min-h-12 min-w-12 rounded-xl border border-stone-300 bg-white text-xl font-bold text-stone-800 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        >
          −
        </button>
        <button
          type="button"
          aria-label="Aumentar 250 gramos"
          disabled={grams + GRAM_STEP > MAX_GRAMS}
          onClick={() => changeBy(1)}
          className="min-h-12 min-w-12 rounded-xl border border-stone-300 bg-white text-xl font-bold text-stone-800 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        >
          +
        </button>
      </div>
    </div>
  );
}
