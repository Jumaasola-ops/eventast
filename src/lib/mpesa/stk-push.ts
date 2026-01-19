/**
 * M-Pesa STK Push Initiation
 * Sends payment prompts to customer's phone
 */

import { getMpesaConfig, getApiBaseUrl } from './config';
import { getAccessToken } from './auth';
import {
  formatPhoneNumber,
  generateTimestamp,
  generatePassword,
  truncate,
} from './utils';

export interface StkPushRequest {
  amount: number;
  phoneNumber: string;
  eventId: string;
  ticketId: string;
  accountReference: string;
  transactionDescription: string;
}

export interface StkPushResponse {
  merchantRequestId: string;
  checkoutRequestId: string;
  responseCode: string;
  responseDescription: string;
  customerMessage: string;
}

/**
 * Initiate STK Push payment request
 */
export async function initiateStkPush(
  request: StkPushRequest
): Promise<StkPushResponse> {
  const config = getMpesaConfig();
  const apiUrl = getApiBaseUrl(config.environment);

  // Validate and format inputs
  const phone = formatPhoneNumber(request.phoneNumber);
  const amount = Math.round(request.amount); // M-Pesa expects whole numbers

  if (amount < 1) {
    throw new Error('Amount must be at least 1 KES');
  }

  // Generate timestamp and password
  const timestamp = generateTimestamp();
  const password = generatePassword(
    config.businessShortCode,
    config.passkey,
    timestamp
  );

  // Get access token
  const token = await getAccessToken();

  // Build request payload
  const payload = {
    BusinessShortCode: config.businessShortCode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: 'CustomerPayBillOnline',
    Amount: amount,
    PartyA: phone,
    PartyB: config.businessShortCode,
    PhoneNumber: phone,
    CallBackURL: config.callbackUrl,
    AccountReference: truncate(request.accountReference, 12),
    TransactionDesc: truncate(request.transactionDescription, 20),
  };

  console.log('[M-Pesa STK Push]', {
    phone,
    amount,
    accountReference: payload.AccountReference,
    timestamp,
  });

  try {
    const response = await fetch(
      `${apiUrl}/mpesa/stkpush/v1/processrequest`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      }
    );

    interface StkPushRawResponse {
      ResponseCode?: string;
      ResponseDescription?: string;
      MerchantRequestID?: string;
      CheckoutRequestID?: string;
      CustomerMessage?: string;
      errorMessage?: string;
    }

    const data = (await response.json()) as StkPushRawResponse;

    if (!response.ok || data.ResponseCode !== '0') {
      const errorMsg = data.errorMessage || data.ResponseDescription || 'Unknown error';
      console.error('[M-Pesa STK Push Error]', errorMsg, data);
      throw new Error(`STK Push failed: ${errorMsg}`);
    }

    return {
      merchantRequestId: String(data.MerchantRequestID || ''),
      checkoutRequestId: String(data.CheckoutRequestID || ''),
      responseCode: String(data.ResponseCode || ''),
      responseDescription: String(data.ResponseDescription || ''),
      customerMessage: String(data.CustomerMessage || ''),
    };
  } catch (error) {
    if (error instanceof Error) {
      console.error('[M-Pesa STK Push Exception]', error.message);
      throw error;
    }
    throw new Error('Failed to initiate STK Push');
  }
}
