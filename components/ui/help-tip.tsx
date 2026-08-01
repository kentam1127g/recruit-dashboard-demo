'use client';

import { useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { MessageCircleQuestion } from 'lucide-react';
import { useHelpVisible } from '@/app/admin/_components/help-visible-provider';

export function HelpTip({ text }: { text: string }) {
  const helpVisible = useHelpVisible();
  const [visible, setVisible] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const ref = useRef<HTMLSpanElement>(null);

  const show = useCallback(() => {
    if (!ref.current) return;
    const r = ref.current.getBoundingClientRect();
    setPos({ top: r.top, left: r.left + r.width / 2 });
    setVisible(true);
  }, []);

  const hide = useCallback(() => setVisible(false), []);

  if (!helpVisible) return null;

  return (
    <span ref={ref} className="ml-1 inline-flex cursor-default items-center"
      onMouseEnter={show} onMouseLeave={hide}>
      <MessageCircleQuestion className="h-3.5 w-3.5 text-ink/40" />
      {visible && createPortal(
        <span
          className="pointer-events-none fixed z-[200] w-48 whitespace-pre-line rounded bg-ink px-2 py-1.5 leading-snug text-white shadow-md"
          style={{ fontSize: '11px', top: pos.top - 8, left: pos.left, transform: 'translateX(-50%) translateY(-100%)' }}
        >
          {text}
        </span>,
        document.body,
      )}
    </span>
  );
}
