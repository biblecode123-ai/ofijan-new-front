// Resolve hook for node --test runs: lets plain Node (type-stripping, no
// bundler) import modules that use the project's "@shared/*" tsconfig alias,
// and redirects 'react' + '@shared/lib/apiClient' to test doubles in this
// directory so the real hook modules execute without a DOM.
//
// Everything else falls through to default resolution. Tests register this
// via node:module's register() before dynamically importing the hooks.
//
// NOTE: 'react' is redirected globally for the whole test process. That is
// safe here because only the hook modules import react in these runs.

const here = (p) => new URL(p, import.meta.url).href;

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "react") {
    return { url: here("./reactHarness.mjs"), shortCircuit: true };
  }

  if (specifier === "@shared/lib/apiClient") {
    return { url: here("./apiClientStub.mjs"), shortCircuit: true };
  }

  if (specifier === "@shared/lib/resolveExamCounts") {
    // Real module — pure and Node-safe (getAuthToken guards on `window`).
    // Tests intercept its /api/exam-counts fetch via globalThis.fetch.
    return { url: here("../../lib/resolveExamCounts.ts"), shortCircuit: true };
  }

  if (specifier === "@shared/lib/academicYear") {
    return { url: here("../../lib/academicYear.ts"), shortCircuit: true };
  }

  if (specifier.startsWith("@shared/")) {
    const rest = specifier.slice("@shared/".length);
    return { url: here("../../" + rest), shortCircuit: true };
  }

  return nextResolve(specifier, context);
}
