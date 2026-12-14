import { checkProof, type ProgressEvent } from "@/lib/pipeline";
import { EVAL_CASES } from "@/lib/eval-cases";
import { isAdminRequest } from "@/lib/admin-auth";

export const maxDuration = 300;

// GET /api/admin/eval?sample=<id>   or   ?text=<url-encoded proof>
// Header: Authorization: Bearer $PROOFSNAP_ADMIN_SECRET
// Runs the full pipeline and returns the final result as JSON (for testing and evals).
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (!isAdminRequest(req)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const id = url.searchParams.get("case") ?? url.searchParams.get("sample");
  const evalCase = EVAL_CASES.find((c) => c.id === id);
  const text = evalCase?.text ?? url.searchParams.get("text") ?? "";
  if (!text) return Response.json({ error: "pass sample or text" }, { status: 400 });
  const events: ProgressEvent[] = [];
  try {
    const result = await checkProof({ text }, (e) => events.push(e));
    const firstError = result.steps.find((s) => s.status === "error")?.id ?? null;
    return Response.json({
      expected: evalCase ? { verdict: evalCase.expectVerdict, errorStep: evalCase.expectErrorStep } : null,
      match: evalCase
        ? result.verdict === evalCase.expectVerdict && (evalCase.expectErrorStep === null || firstError === evalCase.expectErrorStep)
        : null,
      firstErrorStep: firstError,
      verdict: result.verdict,
      headline: result.headline,
      statementFaithful: result.statementFaithful,
      steps: result.steps.map((s) => ({ id: s.id, status: s.status, text: s.text, explanation: s.explanation })),
      conclusionErrors: result.conclusionErrors,
      attempts: result.attempts,
      axioms: result.axioms,
      timings: result.timings,
      lean: result.lean,
      leanOutput: result.leanOutput.slice(0, 3000),
    });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : String(err), events }, { status: 500 });
  }
}
