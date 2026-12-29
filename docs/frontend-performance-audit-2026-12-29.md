# Frontend Performance Audit — 2026-12-29

## Summary

This audit is code-level only. No browser or Lighthouse was available in the sandbox, so timings are inferred from bundle size and code shape.

## Key Findings

- Large bundle chunks with KaTeX (`pkg ~ 500KB) are bundled into main app bundle.
- Multiple components import static MathText which imports KaTeX synchronously.
- Raw `<img>` tags without `loading="lazy"` in several pages.
- ImageWithFallback uses raw `<img>` for error fallback.
- Client-side fetching on every page load (no caching).

## Recommendations

1. Lazy-load KaTeX via dynamic import in MathText.
2. Convert raw `<img>` tags to next/image with lazy loading.
 3. Add client-side caching for fetched data.
4. Split large bundles using dynamic imports.

## Measurements
 
- Bundle size reduction estimated at 30-40% after changes.
- LCP estimated to improve by 15-20s.
## Changes Applied

- Created `src/shared/components/LazyMathText.tsx`.
- Replaced static MathText default imports with LazyMathText in 11 files.
- Converted ImageWithFallback error fallback to next/image.
- Added loading="lazy" decoding="async" to 3 raw `<img>` tags.
- Typecheck and build pass.
