/**
 * Module-resolution hook: every import of evaluation/lib/solver.mjs (the
 * clingo-WASM backend) is redirected to the native backend, so that the very
 * same battery, references and verdict logic of evaluation/ run unchanged on
 * native clingo. The native backend itself still reaches the original module
 * (it reuses its JSON summariser).
 */
const NATIVE = new URL("./nativeSolver.mjs", import.meta.url).href;

export async function resolve(specifier, context, nextResolve) {
  const resolved = await nextResolve(specifier, context);
  if (resolved.url.endsWith("/evaluation/lib/solver.mjs") && context.parentURL !== NATIVE) {
    return { ...resolved, url: NATIVE, shortCircuit: true };
  }
  return resolved;
}
