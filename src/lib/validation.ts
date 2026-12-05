import type { ComplianceStatus } from '../types/portal';

// Synchronized verbatim with firebase-blueprint.json constraints
export const BLUEPRINT_LIMITS = {
  idMax: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  displayNameMax: 100,
  companyNameMax: 120,
  emailMax: 160,
  phoneMax: 40,
  siteNameMax: 120,
  addressLineMax: 200,
  postcodeMax: 16,
  postcodePattern: /^[A-Za-z0-9 ]{2,16}$/,
  panelManufacturerMax: 80,
  dateMax: 32,
  certificateRefMax: 64,
  findingsSummaryMax: 1000,
  zoneOrDeviceMax: 120,
  faultDescriptionMax: 600,
  engineerNotesMax: 600,
  systemTypeMax: 80,
  deviceEstimateMax: 40,
  inquiryNotesMax: 800,
} as const;

export function sanitizeStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function clampInt(value: number, min: number, max: number): number {
  const n = Math.round(Number(value));
  if (Number.isNaN(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function isValidPostcode(postcode: string): boolean {
  return BLUEPRINT_LIMITS.postcodePattern.test(postcode.trim());
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.trim().length <= BLUEPRINT_LIMITS.emailMax;
}

export function addMonthsToIsoDate(isoDate: string, months: number): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    const fallback = new Date();
    fallback.setMonth(fallback.getMonth() + months);
    return fallback.toISOString().slice(0, 10);
  }
  parsed.setUTCMonth(parsed.getUTCMonth() + months);
  return parsed.toISOString().slice(0, 10);
}

export function computeComplianceStatus(nextServiceDue: string): ComplianceStatus {
  const due = new Date(`${nextServiceDue}T00:00:00Z`).getTime();
  if (Number.isNaN(due)) return 'Due Soon';
  const now = Date.now();
  const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'Overdue';
  if (diffDays <= 30) return 'Due Soon';
  return 'Compliant';
}

export function formatUkDate(isoDate: string): string {
  if (!isoDate || isoDate === 'Pending') return 'Pending';
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function daysUntilDue(nextServiceDue: string): number | null {
  const due = new Date(`${nextServiceDue}T00:00:00Z`).getTime();
  if (Number.isNaN(due)) return null;
  return Math.ceil((due - Date.now()) / (1000 * 60 * 60 * 24));
}
