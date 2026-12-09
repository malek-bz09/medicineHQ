'use client';

import { useEffect, useRef } from 'react';

/**
 * Warns before leaving with unsaved changes (spec §9 QCM builder):
 * - closing or reloading the tab, typing a URL: the browser's `beforeunload` prompt;
 * - in-app links (Next `<Link>`, plain `<a>`): a confirm dialog, checked in the
 *   capture phase on `window` so it runs before the router handles the click.
 *
 * Not covered: the browser's own Back/Forward buttons inside the app (the
 * App Router has no blocking API for them).
 */
export function useUnsavedChangesGuard(isDirty: boolean, message: string): void {
  const state = useRef({ isDirty, message });

  useEffect(() => {
    state.current = { isDirty, message };
  }, [isDirty, message]);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!state.current.isDirty) return;
      event.preventDefault();
      // Legacy browsers need returnValue set to show the prompt.
      event.returnValue = '';
    };

    const onClick = (event: MouseEvent) => {
      if (!state.current.isDirty || event.defaultPrevented) return;
      // New tab / window / download: the page stays open.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;
      const url = new URL(anchor.href, window.location.href);
      const here = new URL(window.location.href);
      // Same page, different hash: no navigation.
      if (url.origin === here.origin && url.pathname === here.pathname && url.search === here.search) {
        return;
      }
      if (!window.confirm(state.current.message)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('click', onClick, true);
    };
  }, []);
}
