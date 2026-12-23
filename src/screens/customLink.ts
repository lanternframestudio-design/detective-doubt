import { claimSchema } from '../engine/schema';
import { validateClaim } from '../engine/validate';
import type { Claim, Liar } from '../engine/types';

/** A custom claim travels inside the link. Nothing is uploaded. */
export function encodeClaim(c: Claim): string {
  const bytes = new TextEncoder().encode(JSON.stringify(c));
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** Links can come from anyone, so a claim is only played if it passes the same checks as our own. Code claims are refused. */
export function decodeClaim(text: string): Liar | null {
  try {
    if (!text || text.length > 12000) return null;
    const bytes = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const got = claimSchema.parse(JSON.parse(new TextDecoder().decode(bytes))) as Claim;
    if (got.kind !== 'liar' || got.code || got.fix.code || got.tool === 'CodeStepper') return null;
    return validateClaim(got, 800).errors.length ? null : got;
  } catch { return null; }
}
