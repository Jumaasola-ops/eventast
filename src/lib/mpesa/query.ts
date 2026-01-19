/**
 * M-Pesa Payment Query
 * Query payment status from Safaricom (optional verification)
 */

import { getMpesaConfig, getApiBaseUrl } from './config';
import { getAccessToken } from './auth';
import { generateTimestamp, generatePassword } from './utils';

export interface QueryPaymentResponse {
  responseCode: string;
  responseDescription: string;
  resultCode: number;
  resultDesc: string;
}

/**
 * Query the status of an STK Push payment
 */
export async function queryPaymentStatus(
  checkoutRequestId: string
): Promise<QueryPaymentResponse> {
  const config = getMpesaConfig();
  const apiUrl = getApiBaseUrl(config.environment);

  const timestamp = generateTimestamp();
  const password = generatePassword(
    config.businessShortCode,
    config.passkey,
    timestamp
  );

  const token = await getAccessToken();

  const payload = {
    BusinessShortCode: config.businessShortCode,
    Password: password,
    Timestamp: timestamp,
    CheckoutRequestID: checkoutRequestId,
  };

  try {
    const response = await fetch(
      `${apiUrl}/mpesa/stkpushquery/v1/query`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      }
    );

    interface QueryResponse {
      ResponseCode?: string;
      ResponseDescription?: string;
      ResultCode?: string | number;
      ResultDesc?: string;
      errorMessage?: string;
    }

    const data = (await response.json()) as QueryResponse;

    if (!response.ok) {
      throw new Error(`Query failed: ${data.errorMessage || response.statusText}`);
    }

    return {
      responseCode: String(data.ResponseCode || ''),
      responseDescription: String(data.ResponseDescription || ''),
      resultCode: parseInt(String(data.ResultCode || '1'), 10),
      resultDesc: String(data.ResultDesc || ''),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[M-Pesa Query Error]', message);
    throw error;
  }
}
