import * as React from "react";

const MOBILE_BREAKPOINT = 768;

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(
    undefined,
  );

  React.useEffect(() => {
    // Check if window and matchMedia are available (SSR safety)
    if (typeof window === "undefined") {
      return;
    }

    // Safely check if matchMedia is available and supported
    if (!window.matchMedia) {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
      return;
    }

    try {
      const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);

      // Ensure mql is a valid object with methods
      if (!mql || typeof mql !== 'object') {
        setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
        return;
      }

      const onChange = () => {
        setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
      };

      // Use addEventListener if available
      if (typeof mql.addEventListener === "function") {
        setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
        mql.addEventListener("change", onChange);

        return () => {
          if (typeof mql.removeEventListener === "function") {
            mql.removeEventListener("change", onChange);
          }
        };
      } else {
        // Fallback - just set the initial value without listeners
        setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
      }
    } catch (error) {
      // If anything goes wrong, fall back to innerWidth check
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    }
  }, []);

  return !!isMobile;
}

