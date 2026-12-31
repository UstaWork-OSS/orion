'use client';

import { useRouter } from 'next/navigation';
import { useCopy, useLang } from '@/components/LangProvider';
import type { Lang } from '@/lib/contract';
import { rememberLang } from '@/lib/lang';

const LANGS: Lang[] = ['en', 'tr'];

/** Changes the language in place: same page, same scroll position. */
export function LangSwitch() {
  const router = useRouter();
  const current = useLang();
  const copy = useCopy();
  function choose(lang: Lang) {
    if (lang === current) return;
    rememberLang(lang);
    router.refresh();
  }
  return (
    <div className="segmented" role="group" aria-label={copy.header.language}>
      {LANGS.map((lang) => (
        <button key={lang} type="button" aria-pressed={lang === current} onClick={() => choose(lang)}>
          {lang.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
