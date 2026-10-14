"use client";

import { useEffect, useState, useCallback, RefObject } from 'react';

interface UseFullscreenOptions {
  onEnter?: () => void;
  onExit?: () => void;
}

/**
 * Reusable Fullscreen API hook.
 *
 * Tracks browser full-screen state, requests/exits full-screen on a target
 * element (with vendor-prefix fallbacks), and cleans up event listeners.
 *
 * Safe on SSR / unsupported browsers: isSupported is false and all
 * operations resolve without throwing.
 */
export function useFullscreen(
  elementRef?: RefObject<HTMLElement | null>,
  options?: UseFullscreenOptions
) {
  const { onEnter, onExit } = options ?? {};
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isSupported =
    typeof document !== 'undefined' &&
    !!(
      document.fullscreenEnabled ||
      (document as any).webkitFullscreenEnabled ||
      (document as any).mozFullScreenEnabled
    );

  const requestFullscreen = useCallback(async (): Promise<boolean> => {
    if (typeof document === 'undefined' || !isSupported) return false;

    const el = (elementRef?.current ?? document.documentElement) as any;
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      } else if (el.mozRequestFullScreen) {
        await el.mozRequestFullScreen();
      } else if (el.msRequestFullscreen) {
        await el.msRequestFullscreen();
      }
      return true;
    } catch {
      return false;
    }
  }, [isSupported, elementRef]);

  const exitFullscreen = useCallback(async (): Promise<boolean> => {
    if (typeof document === 'undefined' || !document.fullscreenElement) return false;
    try {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if ((document as any).webkitExitFullscreen) {
        await (document as any).webkitExitFullscreen();
      } else if ((document as any).mozCancelFullScreen) {
        await (document as any).mozCancelFullScreen();
      } else if ((document as any).msExitFullscreen) {
        await (document as any).msExitFullscreen();
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;

    const handler = () => {
      const fs = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      setIsFullscreen(fs);
      if (fs) {
        onEnter?.();
      } else {
        onExit?.();
      }
    };

    document.addEventListener('fullscreenchange', handler);
    document.addEventListener('webkitfullscreenchange', handler);
    document.addEventListener('mozfullscreenchange', handler);

    return () => {
      document.removeEventListener('fullscreenchange', handler);
      document.removeEventListener('webkitfullscreenchange', handler);
      document.removeEventListener('mozfullscreenchange', handler);
    };
  }, [onEnter, onExit]);

  return {
    isFullscreen,
    isSupported,
    requestFullscreen,
    exitFullscreen,
  };
}
