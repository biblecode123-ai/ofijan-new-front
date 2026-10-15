// Resolve hook for node --test runs: maps the project's "@shared/*" and "@/*"
// tsconfig aliases to real files so plain Node (type-stripping, no bundler)
// can import normalizeHomeData.ts directly. Extensionless specifiers get
// .ts/.mts/.mjs/index candidates probed with readFileSync in resolve, so the
// default load phase never sees a missing file. Everything else falls through
// to default resolution.

import { readFileSync } from "node:fs";

// from src/apps/home/lib/__tests__/ → src/
const here = (p) => new URL(p, import.meta.url).href;

const EXT_CANDIDATES = (rest) => [
  rest,
  `${rest}.ts`,
  `${rest}.mts`,
  `${rest}.mjs`,
  `${rest}/index.ts`,
];

export async function resolve(specifier, context, nextResolve) {
  const aliased = specifier.startsWith("@shared/")
    ? ["../../../../shared/", specifier.slice("@shared/".length)]
    : specifier.startsWith("@/")
      ? ["../../../../", specifier.slice("@/".length)]
      : null;

  if (aliased) {
    const [prefix, rest] = aliased;
    for (const candidate of EXT_CANDIDATES(rest)) {
      try {
        const url = new URL(prefix + candidate, import.meta.url);
        readFileSync(url);
        return { url: url.href, shortCircuit: true };
      } catch {
        /* try next candidate */
      }
    }
    // Nothing matched on disk — let the default loader produce the error.
    return { url: here(prefix + rest), shortCircuit: true };
  }

  return nextResolve(specifier, context);
}
