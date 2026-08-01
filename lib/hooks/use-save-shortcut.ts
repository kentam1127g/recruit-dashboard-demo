'use client';

import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

type Options = {
  enabled?: boolean;
  scopeRef?: RefObject<HTMLElement | null>;
  onSave: () => void | Promise<void>;
};

export function useSaveShortcut({ enabled = true, scopeRef, onSave }: Options) {
  const onSaveRef = useRef(onSave);

  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(event: KeyboardEvent) {
      const isSave = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's';
      if (!isSave || event.isComposing) return;

      if (scopeRef?.current) {
        const active = document.activeElement;
        if (active && !scopeRef.current.contains(active)) return;
      }

      event.preventDefault();
      void onSaveRef.current();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, scopeRef]);
}
