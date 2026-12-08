import { occasionLine, wishCountLabel } from './format';

describe('format', () => {
  it('builds the occasion line from occasion and date', () => {
    expect(occasionLine('Birthday', '2027-01-12')).toBe('BIRTHDAY · 12 JANUARY');
    expect(occasionLine(null, '2027-06-20')).toBe('20 JUNE');
    expect(occasionLine('Wedding', null)).toBe('WEDDING');
    expect(occasionLine(null, null)).toBe('');
  });

  it('counts wishes', () => {
    expect(wishCountLabel(1)).toBe('1 wish');
    expect(wishCountLabel(5)).toBe('5 wishes');
  });
});
