'use client';

import { useCopy } from '@/components/LangProvider';
import { useToast } from '@/components/ToastProvider';
import { fill } from '@/lib/copy';

/** Copies a value; `what` names it for the message and for screen readers. */
export function CopyButton({ value, what }: { value: string; what: string }) {
  const { clipboard } = useCopy();
  const showToast = useToast();
  async function copyValue() {
    try {
      // Missing on pages served without TLS, which also ends in the catch.
      await navigator.clipboard.writeText(value);
      showToast(fill(clipboard.copied, { what }));
    } catch {
      showToast(clipboard.failed);
    }
  }
  return (
    <button type="button" className="btn btn-secondary btn-sm" aria-label={fill(clipboard.copyWhat, { what })} onClick={() => void copyValue()}>
      {clipboard.copy}
    </button>
  );
}
