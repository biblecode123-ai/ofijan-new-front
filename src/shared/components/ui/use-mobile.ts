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
      
      // Use addEventListener if available, fallback to deprecated addListener for older browsers
      if (typeof mql.addEventListener === "function") {
        mql.addEventListener("change", onChange);
        setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
        
        return () => {
          if (typeof mql.removeEventListener === "function") {
            mql.removeEventListener("change", onChange);
          }
        };
      } else if (mql && typeof mql.addListener === "function") {
        try {
          mql.addListener(onChange);
          setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
          
          return () => {
            if (mql.removeListener && typeof mql.removeListener === "function") {
              mql.removeListener(onChange);
            }
          };
        } catch (e) {
          // If addListener fails, fall back to static check
          setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
        }
      } else {
        // Fallback if neither method is available
        setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
      }
    } catch (error) {
      // If anything goes wrong, fall back to innerWidth check
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    }
  }, []);

  return !!isMobile;
}

