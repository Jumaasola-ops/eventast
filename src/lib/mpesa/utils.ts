/**
 * M-Pesa Utility Functions
 * Phone formatting, timestamp generation, password hashing
 */

import crypto from 'crypto';

/**
 * Normalize Kenyan phone numbers to international format 2547XXXXXXXX
 */
export function formatPhoneNumber(phone: string): string {
  // Remove all non-digits
  const digits = phone.replace(/\D/g, '');

  // If already starts with 254, return as is
  if (digits.startsWith('254')) {
    return digits;
  }

  // If starts with 0, replace with 254
  if (digits.startsWith('0')) {
    return `254${digits.slice(1)}`;
  }

  // If starts with 7 (just the 7), prepend 254
  if (digits.startsWith('7')) {
    return `254${digits}`;
  }

  // Fallback: prepend 254
  return `254${digits}`;
}

/**
 * Generate M-Pesa compatible timestamp (YYYYMMDDHHmmss)
 */
export function generateTimestamp(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  return `${year}${month}${day}${hours}${minutes}${seconds}`;
}

/**
 * Generate M-Pesa STK Push password
 * Password = Base64(BusinessShortCode + Passkey + Timestamp)
 */
export function generatePassword(
  businessShortCode: string,
  passkey: string,
  timestamp: string
): string {
  const combined = `${businessShortCode}${passkey}${timestamp}`;
  return Buffer.from(combined).toString('base64');
}

/**
 * Validate phone number format
 */
export function isValidPhoneNumber(phone: string): boolean {
  const formatted = formatPhoneNumber(phone);
  return /^254\d{9}$/.test(formatted);
}

/**
 * Truncate string to max length
 */
export function truncate(value: string, maxLength: number): string {
  return value.slice(0, maxLength);
}

/**
 * Generate a unique request ID
 */
export function generateRequestId(): string {
  return `${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
}
