"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A text field whose value is kept in the address bar. Typing is shown at once, and the address is
 * updated after a short pause. A change that comes from the address (Clear all, Back) replaces the text.
 */
export function useDebouncedField(
  valueInAddress: string,
  commit: (value: string) => void,
  delayMs = 350,
): readonly [string, (value: string) => void] {
  const [text, setText] = useState(valueInAddress);
  const lastCommitted = useRef(valueInAddress);
  const commitRef = useRef(commit);

  useEffect(() => {
    commitRef.current = commit;
  }, [commit]);

  useEffect(() => {
    if (valueInAddress !== lastCommitted.current) {
      lastCommitted.current = valueInAddress;
      setText(valueInAddress);
    }
  }, [valueInAddress]);

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === lastCommitted.current) return;
    const timer = setTimeout(() => {
      lastCommitted.current = trimmed;
      commitRef.current(trimmed);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [text, delayMs]);

  return [text, setText] as const;
}
