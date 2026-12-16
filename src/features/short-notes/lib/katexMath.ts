/**
 * KaTeX and its stylesheet (~270 KB together). Imported only with a dynamic
 * import() from ShortNoteContentRenderer, once a note that contains math is
 * on screen, so the short-notes pages don't download it up front.
 */
import katex from "katex";
import "katex/dist/katex.min.css";

export function renderTex(math: string, displayMode: boolean): string {
  return katex.renderToString(math, { displayMode, throwOnError: false });
}
