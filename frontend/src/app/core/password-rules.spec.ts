import { hasOnlyAllowedCharacters, isValidPassword, PASSWORD_RULES } from './password-rules';

const met = (password: string) =>
  Object.fromEntries(PASSWORD_RULES.map((rule) => [rule.id, rule.test(password)]));

describe('password rules', () => {
  it('reports each rule separately', () => {
    expect(met('abc')).toEqual({
      length: false,
      upper: false,
      lower: true,
      digit: false,
      special: false,
    });
    expect(met('Abcdefg1')).toEqual({
      length: true,
      upper: true,
      lower: true,
      digit: true,
      special: false,
    });
  });

  it('accepts a password that meets every rule, like the seeded users have', () => {
    expect(isValidPassword('Kotekkkkkkkkkk12!')).toBe(true);
  });

  it('rejects passwords longer than 20 characters', () => {
    expect(isValidPassword('Abcdefghijklmnopqr1!x')).toBe(false);
  });

  it('rejects characters the backend does not allow', () => {
    expect(hasOnlyAllowedCharacters('Abcdefg1!#')).toBe(false);
    expect(isValidPassword('Abcdef g1!')).toBe(false);
  });
});
