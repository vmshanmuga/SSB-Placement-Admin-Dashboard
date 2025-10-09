// Application Configuration Constants

export const AUTH_CONFIG = {
  DOMAIN_RESTRICTION: '@scaler.com',
  SESSION_KEY: 'ssb_auth_session',
  FIREBASE_PROJECT_ID: 'ssb-admin-placement-dashboard',
} as const;

export const API_CONFIG = {
  BASE_URL: 'https://script.google.com/macros/s/AKfycbw-RfFHUTOivCUTT25HWtxFtb6Wi6IO0pWLkf7-gJ4hGGNXM5fhjYaSKf-mfVoMntL3Wg/exec',
  TIMEOUT: 120000, // 2 minutes - increased for large data processing
  SHEET_ID: '12WJj4BprOfOIcky966OB07fQ0cOGfHyPfql8JoopORA',
} as const;

export const ACCESS_LEVELS = {
  STUDENT: 'student',
  ADMIN: 'admin',
  PLACEMENT_TEAM: 'placement_team',
} as const;

export const APPLICATION_STATUSES = {
  APPLIED: 'APPLIED',
  IN_PROGRESS: 'IN_PROGRESS',
  OFFERED: 'OFFERED',
  REJECTED: 'REJECTED',
  ON_HOLD: 'ON_HOLD',
  UNKNOWN: 'UNKNOWN',
} as const;

export const ROUTES = {
  LOGIN: '/login',
  DASHBOARD: '/',
  STUDENTS: '/students',
  COMPANIES: '/companies',
} as const;

// Sheet configurations
export const SHEET_NAMES = {
  COMPANIES: 'Companies',
  ACCESS: 'Access',
  DETAILS: 'Details from Placement Tracker 2024',
} as const;

// Data type filters for tabs
export const DATA_TYPES = {
  ALL: 'all',
  INTERNSHIP: 'Internship',
  FULL_TIME: 'Full-Time',
  PPO: 'PPO',
} as const;