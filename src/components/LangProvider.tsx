'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { Lang } from '@/lib/contract';
import { copyFor, type Copy } from '@/lib/copy';
import { DEFAULT_LANG } from '@/lib/lang';

const LangContext = createContext<Lang>(DEFAULT_LANG);

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext value={lang}>{children}</LangContext>;
}

/** The page's language in a client component; English outside the provider. */
export function useLang(): Lang {
  return useContext(LangContext);
}

export function useCopy(): Copy {
  return copyFor(useLang());
}
