import { timingSafeEqual } from "node:crypto";

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Admin routes take the secret only in the Authorization header (`Bearer <secret>`), never in the URL,
 * so it can't end up in access logs, browser history or Referer headers.
 * Accepts PROOFSNAP_ADMIN_SECRET, or CRON_SECRET when `allowCron` is set (Vercel cron sends that one).
 */
export function isAdminRequest(req: Request, opts: { allowCron?: boolean } = {}): boolean {
  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return false;
  const token = header.slice("Bearer ".length);
  const admin = process.env.PROOFSNAP_ADMIN_SECRET;
  const cron = process.env.CRON_SECRET;
  if (admin && admin.length >= 16 && same(token, admin)) return true;
  if (opts.allowCron && cron && cron.length >= 16 && same(token, cron)) return true;
  return false;
}
