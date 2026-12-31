import { describe, expect, it } from 'vitest';
import { fill } from '@/lib/copy';
import { formatMoney } from '@/lib/money';

describe('fill', () => {
  it('fills named values and keeps unknown ones', () => {
    expect(fill('{a} and {b}', { a: 1 })).toBe('1 and {b}');
  });
});

describe('formatMoney', () => {
  it('writes cents as dollars, with cents only when there are some', () => {
    expect(formatMoney(0)).toBe('$0');
    expect(formatMoney(4800)).toBe('$48');
    expect(formatMoney(4850)).toBe('$48.50');
    expect(formatMoney(125005)).toBe('$1,250.05');
  });
});
