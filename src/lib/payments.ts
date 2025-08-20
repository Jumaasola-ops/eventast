import crypto from 'crypto';

const {
  PAYSTACK_SECRET_KEY,
  MPESA_CONSUMER_KEY,
  MPESA_CONSUMER_SECRET,
  MPESA_PASSKEY,
  MPESA_SHORTCODE,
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

// M-Pesa Daraja STK Push
async function mpesaAuthToken(): Promise<string> {
  if (!MPESA_CONSUMER_KEY || !MPESA_CONSUMER_SECRET) {
    throw new Error('M-Pesa consumer credentials not configured');
  }
  const auth = Buffer.from(`${MPESA_CONSUMER_KEY}:${MPESA_CONSUMER_SECRET}`).toString('base64');
  const res = await fetch('https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', {
    headers: { Authorization: `Basic ${auth}` },
  });
  type MpesaAuth = { access_token?: string };
  const json = (await res.json()) as MpesaAuth;
  if (!json?.access_token) throw new Error('Failed to acquire M-Pesa token');
  return json.access_token;
}

export async function mpesaStkPush(params: {
  amount: number;
  phone: string; // in 2547xxxxxxxx format
  accountReference: string;
  transactionDesc: string;
  callbackUrl: string;
}): Promise<{ MerchantRequestID: string; CheckoutRequestID: string }>{
  if (!MPESA_SHORTCODE || !MPESA_PASSKEY) throw new Error('M-Pesa shortcode/passkey not configured');
  const token = await mpesaAuthToken();
  const timestamp = new Date()
    .toISOString()
    .replace(/[-:TZ.]/g, '')
    .slice(0, 14);
  const password = Buffer.from(`${MPESA_SHORTCODE}${MPESA_PASSKEY}${timestamp}`).toString('base64');
  const body = {
    BusinessShortCode: Number(MPESA_SHORTCODE),
    Password: password,
    Timestamp: timestamp,
    TransactionType: 'CustomerPayBillOnline',
    Amount: Math.round(params.amount),
    PartyA: params.phone,
    PartyB: Number(MPESA_SHORTCODE),
    PhoneNumber: params.phone,
    CallBackURL: params.callbackUrl,
    AccountReference: params.accountReference.slice(0, 12),
    TransactionDesc: params.transactionDesc.slice(0, 20),
  };
  const res = await fetch('https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  type MpesaStkResp = { ResponseCode?: string; MerchantRequestID?: string; CheckoutRequestID?: string; errorMessage?: string };
  const json = (await res.json()) as MpesaStkResp;
  if (!res.ok || json?.ResponseCode !== '0') {
    throw new Error(`M-Pesa STK push failed: ${json?.errorMessage || res.statusText}`);
  }
  return { MerchantRequestID: String(json.MerchantRequestID), CheckoutRequestID: String(json.CheckoutRequestID) };
}

export function normalizePhoneKE(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('254')) return digits;
  if (digits.startsWith('0')) return `254${digits.slice(1)}`;
  if (digits.startsWith('7')) return `254${digits}`;
  return digits;
}


