/**
 * Mirrors the backend rule in RegisterUserRequest:
 * 8–20 characters, an uppercase letter, a lowercase letter, a digit and one of @$!%*?&,
 * using only letters, digits and those special characters.
 */
export const SPECIAL_CHARACTERS = '@$!%*?&';

export interface PasswordRule {
  id: 'length' | 'upper' | 'lower' | 'digit' | 'special';
  label: string;
  test: (password: string) => boolean;
}

export const PASSWORD_RULES: readonly PasswordRule[] = [
  { id: 'length', label: '8–20 characters', test: (p) => p.length >= 8 && p.length <= 20 },
  { id: 'upper', label: 'Uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'Lowercase letter', test: (p) => /[a-z]/.test(p) },
  { id: 'digit', label: 'Digit', test: (p) => /\d/.test(p) },
  { id: 'special', label: `Special: ${SPECIAL_CHARACTERS}`, test: (p) => /[@$!%*?&]/.test(p) },
];

/** True when the password contains only characters the backend accepts. */
export function hasOnlyAllowedCharacters(password: string): boolean {
  return /^[A-Za-z\d@$!%*?&]*$/.test(password);
}

export function isValidPassword(password: string): boolean {
  return PASSWORD_RULES.every((rule) => rule.test(password)) && hasOnlyAllowedCharacters(password);
}
