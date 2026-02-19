import crypto from 'crypto';
import { initiateStkPush } from './mpesa';
import { formatPhoneNumber } from './mpesa/utils';

const {
  PAYSTACK_SECRET_KEY,
  SITE_URL,
} = process.env as Record<string, string | undefined>;

export type PaymentMethod = 'paystack' | 'mpesa';

export function getSiteUrl(): string | null {
  if (!SITE_URL) return null;
  return SITE_URL.replace(/\/$/, '');
}

export async function paystackInitialize(params: {
  amount: number; // in base currency units
  email: string;
  reference: string; // our generated reference to correlate
  callbackUrl?: string;
  metadata?: Record<string, unknown>;
}): Promise<{ authorization_url: string; access_code?: string; reference: string }>{
  if (!PAYSTACK_SECRET_KEY) {
    throw new Error('PAYSTACK_SECRET_KEY not configured');
  }
  const res = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
    },
    body: JSON.stringify({
      amount: Math.round(params.amount * 100),
      email: params.email,
      reference: params.reference,
      callback_url: params.callbackUrl,
      metadata: params.metadata ?? {},
    }),
  });
  type PaystackInitResponse = { status: boolean; message?: string; data: { authorization_url: string; access_code?: string; reference: string } };
  const payload = (await res.json()) as PaystackInitResponse;
  if (!res.ok || !payload?.status) {
    throw new Error(`Paystack init failed: ${payload?.message || res.statusText}`);
  }
  return payload.data;
}

export function verifyPaystackSignature(rawBody: string, signatureHeader: string | null | undefined): boolean {
  if (!PAYSTACK_SECRET_KEY || !signatureHeader) return false;
  const computed = crypto.createHmac('sha512', PAYSTACK_SECRET_KEY).update(rawBody).digest('hex');
  // Use timing-safe comparison
  const a = Buffer.from(computed, 'hex');
  const b = Buffer.from(signatureHeader, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function paystackVerify(reference: string): Promise<{ success: boolean; data?: unknown }>{
  if (!PAYSTACK_SECRET_KEY) throw new Error('PAYSTACK_SECRET_KEY not configured');
  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` },
  });
  type PaystackVerifyResponse = { status: boolean; data?: { status?: string } };
  const json = (await res.json()) as PaystackVerifyResponse;
  if (!res.ok || !json?.status) return { success: false };
  const status = String(json.data?.status || '').toLowerCase();
  return { success: status === 'success', data: json.data };
}

// M-Pesa Daraja STK Push (delegated to modular library with env-aware config)
export async function mpesaStkPush(params: {
  amount: number;
  phone: string; // in 2547xxxxxxxx format
  accountReference: string;
  transactionDesc: string;
  callbackUrl: string;
}): Promise<{ MerchantRequestID: string; CheckoutRequestID: string }>{
  try {
    const response = await initiateStkPush({
      amount: params.amount,
      phoneNumber: params.phone,
      eventId: params.accountReference,
      ticketId: params.accountReference,
      accountReference: params.accountReference,
      transactionDescription: params.transactionDesc,
    });
    return {
      MerchantRequestID: response.merchantRequestId,
      CheckoutRequestID: response.checkoutRequestId,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[mpesaStkPush] Error:', message);
    throw error;
  }
}

export function normalizePhoneKE(phone: string): string {
  return formatPhoneNumber(phone);
}


