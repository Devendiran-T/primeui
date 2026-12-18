export type PasswordStrengthLevel = 'Weak' | 'Fair' | 'Good' | 'Strong';

export interface PasswordRequirements {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function evaluatePasswordRequirements(password: string): PasswordRequirements {
  return {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };
}

export function getPasswordStrength(password: string): {
  level: PasswordStrengthLevel;
  score: number;
  requirements: PasswordRequirements;
} {
  const reqs = evaluatePasswordRequirements(password);
  const score = Object.values(reqs).filter(Boolean).length;

  let level: PasswordStrengthLevel = 'Weak';
  if (score >= 5) level = 'Strong';
  else if (score >= 4) level = 'Good';
  else if (score >= 3) level = 'Fair';

  return { level, score, requirements: reqs };
}
