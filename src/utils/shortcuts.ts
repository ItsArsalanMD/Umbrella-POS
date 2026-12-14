/*
 * Project: Umbrella-POS
 * Reusable POS keyboard shortcut dispatcher & hook
 */
import { useRef, useEffect } from 'react';

// ----------------------------------------------------------------------

export type PosShortcutAction =
  | 'focusBarcode'
  | 'focusCustomer'
  | 'newTab'
  | 'holdCart'
  | 'recallCart'
  | 'checkout'
  | 'escape';

export type PosShortcutHandlers = Partial<Record<PosShortcutAction, () => void>>;

export const POS_SHORTCUT_DEFINITIONS: Array<{
  action: PosShortcutAction;
  keys: string;
  label: string;
}> = [
  { action: 'focusBarcode', keys: 'F2', label: 'Focus Barcode / Scan Input' },
  { action: 'focusCustomer', keys: 'F3', label: 'Select / Search Customer' },
  { action: 'newTab', keys: 'F4 / Ctrl+T', label: 'Open New POS Register Tab' },
  { action: 'holdCart', keys: 'F8', label: 'Hold Active Cart' },
  { action: 'recallCart', keys: 'F9', label: 'Recall Held Cart' },
  { action: 'checkout', keys: 'F12 / Ctrl+Enter', label: 'Tender / Complete Sale' },
  { action: 'escape', keys: 'Esc', label: 'Close Modal / Cancel Popup' },
];

export interface UsePosShortcutsOptions {
  enabled?: boolean;
}

/**
 * Reusable POS Register keyboard shortcut hook.
 * Safely handles F2, F3, F4/Ctrl+T, F8, F9, F12/Ctrl+Enter, and Esc even when focus is inside inputs.
 */
export function usePosShortcuts(
  handlers: PosShortcutHandlers,
  options: UsePosShortcutsOptions = {}
) {
  const { enabled = true } = options;
  const handlersRef = useRef<PosShortcutHandlers>(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!enabled) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      const current = handlersRef.current;
      const key = event.key;
      const isCtrlOrMeta = event.ctrlKey || event.metaKey;

      if (key === 'F2' && !isCtrlOrMeta && !event.altKey) {
        if (current.focusBarcode) {
          event.preventDefault();
          current.focusBarcode();
        }
        return;
      }

      if (key === 'F3' && !isCtrlOrMeta && !event.altKey) {
        if (current.focusCustomer) {
          event.preventDefault();
          current.focusCustomer();
        }
        return;
      }

      if (
        (key === 'F4' && !isCtrlOrMeta && !event.altKey) ||
        (isCtrlOrMeta && !event.altKey && !event.shiftKey && key.toLowerCase() === 't')
      ) {
        if (current.newTab) {
          event.preventDefault();
          current.newTab();
        }
        return;
      }

      if (key === 'F8' && !isCtrlOrMeta && !event.altKey) {
        if (current.holdCart) {
          event.preventDefault();
          current.holdCart();
        }
        return;
      }

      if (key === 'F9' && !isCtrlOrMeta && !event.altKey) {
        if (current.recallCart) {
          event.preventDefault();
          current.recallCart();
        }
        return;
      }

      if (
        (key === 'F12' && !isCtrlOrMeta && !event.altKey) ||
        (isCtrlOrMeta && !event.altKey && key === 'Enter')
      ) {
        if (current.checkout) {
          event.preventDefault();
          current.checkout();
        }
        return;
      }

      if (key === 'Escape') {
        if (current.escape) {
          current.escape();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled]);
}
