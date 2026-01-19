/**
 * M-Pesa Daraja API Configuration
 * Handles environment variables and configuration for Safaricom integration
 */

export interface MpesaConfig {
  consumerKey: string;
  consumerSecret: string;
  businessShortCode: string;
  passkey: string;
  callbackUrl: string;
  environment: 'sandbox' | 'production';
}

export function getMpesaConfig(): MpesaConfig {
  const {
    MPESA_CONSUMER_KEY,
    MPESA_CONSUMER_SECRET,
    MPESA_SHORTCODE,
    MPESA_PASSKEY,
    MPESA_CALLBACK_URL,
    MPESA_ENV = 'sandbox',
  } = process.env;

  if (!MPESA_CONSUMER_KEY) {
    throw new Error('MPESA_CONSUMER_KEY not configured in environment');
  }
  if (!MPESA_CONSUMER_SECRET) {
    throw new Error('MPESA_CONSUMER_SECRET not configured in environment');
  }
  if (!MPESA_SHORTCODE) {
    throw new Error('MPESA_SHORTCODE not configured in environment');
  }
  if (!MPESA_PASSKEY) {
    throw new Error('MPESA_PASSKEY not configured in environment');
  }
  if (!MPESA_CALLBACK_URL) {
    throw new Error('MPESA_CALLBACK_URL not configured in environment');
  }

  return {
    consumerKey: MPESA_CONSUMER_KEY,
    consumerSecret: MPESA_CONSUMER_SECRET,
    businessShortCode: MPESA_SHORTCODE,
    passkey: MPESA_PASSKEY,
    callbackUrl: MPESA_CALLBACK_URL,
    environment: (MPESA_ENV as 'sandbox' | 'production') || 'sandbox',
  };
}

export function getApiBaseUrl(environment: 'sandbox' | 'production'): string {
  return environment === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke';
}
