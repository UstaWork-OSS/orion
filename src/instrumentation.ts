import { assertAppSecret } from '@/lib/secret';

/**
 * Validates required runtime secrets when the Node.js server starts (skipped
 * during static build phase) so misconfigured deployments fail closed at boot.
 */
export function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NEXT_PHASE !== 'phase-production-build') {
    assertAppSecret();
  }
}
