import { cookies } from 'next/headers';
import type { Lang } from '@/lib/contract';
import { LANG_COOKIE, toLang } from '@/lib/lang';

/** The language of the present request. Server components only. */
export async function getLang(): Promise<Lang> {
  return toLang((await cookies()).get(LANG_COOKIE)?.value);
}
