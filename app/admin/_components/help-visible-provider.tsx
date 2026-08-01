'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

const HelpVisibleCtx    = createContext(false);
const HelpVisibleToggle = createContext<() => void>(() => {});

export function useHelpVisible() { return useContext(HelpVisibleCtx); }
export function useHelpToggle()  { return useContext(HelpVisibleToggle); }

export function HelpVisibleProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  return (
    <HelpVisibleCtx.Provider value={visible}>
      <HelpVisibleToggle.Provider value={() => setVisible((v) => !v)}>
        {children}
      </HelpVisibleToggle.Provider>
    </HelpVisibleCtx.Provider>
  );
}
