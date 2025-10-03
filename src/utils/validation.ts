// Validation Utilities
import { AUTH_CONFIG } from '@/constants/config';

export function validateEmail(email: string): boolean {
  return email.endsWith(AUTH_CONFIG.DOMAIN_RESTRICTION);
}

export function validateRole(role: string): boolean {
  const validRoles = ['admin', 'user'];
  return validRoles.includes(role.toLowerCase());
}

export function isValidCTC(ctc: number): boolean {
  return ctc >= 0.1 && ctc <= 200;
}

export function sanitizeSearchQuery(query: string): string {
  return query.toLowerCase().trim();
}