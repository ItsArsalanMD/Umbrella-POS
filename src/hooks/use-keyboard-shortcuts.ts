/*
 * Project: Umbrella-POS 
 * Company: Umbrella Intelligence Private Limited
 * Copyright (c) 2026 Umbrella Intelligence Private Limited
 * All Rights Reserved.
 *
 * Unauthorized copying, distribution, or modification of this file
 * is strictly prohibited.
 *
 * Developed by: Umbrella Intelligence Private Limited
 * Date: 2026-04-15
 */
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export function useKeyboardShortcuts() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;

      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable;

      // Esc: Let the app handle it globally, but also dispatch custom event for generic popovers
      if (event.key === 'Escape') {
        window.dispatchEvent(new CustomEvent('app:escape'));
        // We do NOT prevent default here so MUI dialogs still work naturally.
        return;
      }

      // Forms: Ctrl+S and Ctrl+Enter (Bypass isInput check because they SHOULD work in forms)
      if ((event.ctrlKey || event.metaKey) && (event.key === 's' || event.key === 'Enter')) {
        event.preventDefault();

        // Find the closest form to the active element, or the first form in the document
        const form = target.closest('form') || document.querySelector('form');

        if (form) {
          // Trigger the standard HTML5 validation and React form submission
          form.requestSubmit();
        } else {
          // Fallback: look for a primary submit button in the document (like in a Dialog without a form tag)
          const submitButton = document.querySelector(
            'button[type="submit"]'
          ) as HTMLButtonElement | null;
          if (submitButton) {
            submitButton.click();
          }
        }
        return;
      }

      // Stop processing any OTHER shortcuts if user is currently typing in an input
      if (isInput) return;

      // Handle "?" for help
      if (event.key === '?') {
        event.preventDefault();
        window.dispatchEvent(new CustomEvent('app:open-shortcuts-help'));
      }

      // Handle "Ctrl + K" for search
      if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
        event.preventDefault();
        window.dispatchEvent(new CustomEvent('app:focus-search'));
      }

      // Handle "Alt + [1-0]" for navigation
      if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        switch (event.key) {
          case '1':
            event.preventDefault();
            navigate('/dashboard');
            break;
          case '2':
            event.preventDefault();
            navigate('/dashboard/products');
            break;
          case '3':
            event.preventDefault();
            navigate('/purchase');
            break;
          case '4':
            event.preventDefault();
            navigate('/suppliers');
            break;
          case '5':
            event.preventDefault();
            navigate('/dashboard/expenses');
            break;
          case '6':
            event.preventDefault();
            navigate('/administration/users');
            break;
          case '7':
            event.preventDefault();
            navigate('/orders');
            break;
          case '8':
            event.preventDefault();
            navigate('/dashboard/customer');
            break;
          case '9':
            event.preventDefault();
            navigate('/dashboard/reports/sales');
            break;
          case '0':
            event.preventDefault();
            navigate('/dashboard/settings');
            break;
          default:
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [navigate]);
}
