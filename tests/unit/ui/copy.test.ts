import { describe, expect, it } from 'vitest';
import { copyFor, fill } from '@/lib/copy';
import { localize, toLang } from '@/lib/lang';
import { formatMoney } from '@/lib/money';

function placeholders(node: unknown, path = ''): string[] {
  if (typeof node === 'string') return [`${path}:${(node.match(/\{\w+\}/g) ?? []).sort().join()}`];
  return Object.entries(node as object).flatMap(([key, value]) => placeholders(value, `${path}.${key}`));
}

describe('copy', () => {
  it('has the same keys and the same values to fill in both languages', () => {
    expect(placeholders(copyFor('tr'))).toEqual(placeholders(copyFor('en')));
  });

  it('fills named values and keeps unknown ones', () => {
    expect(fill('{a} and {b}', { a: 1 })).toBe('1 and {b}');
  });
});

describe('language', () => {
  it('falls back to English', () => {
    expect(toLang('tr')).toBe('tr');
    expect(toLang('xx')).toBe('en');
    expect(toLang(undefined)).toBe('en');
    expect(localize({ en: 'Mug', tr: '' }, 'tr')).toBe('Mug');
  });
});

describe('formatMoney', () => {
  it('writes kuruş as lira in each language', () => {
    expect(formatMoney(125000, 'en')).toBe('₺1,250');
    expect(formatMoney(125000, 'tr')).toBe('₺1.250');
    expect(formatMoney(125050, 'tr')).toBe('₺1.250,50');
  });
});
