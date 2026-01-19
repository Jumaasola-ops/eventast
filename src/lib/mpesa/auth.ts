/**
 * M-Pesa Daraja API Authentication
 * Generates and caches OAuth access tokens with expiry handling
 */

import { getMpesaConfig, getApiBaseUrl } from './config';

interface TokenCache {
  token: string;
  expiresAt: number;
}

let tokenCache: TokenCache | null = null;

/**
 * Get a valid access token, using cache if available and not expired
 */
export async function getAccessToken(): Promise<string> {
  const now = Date.now();

  // Return cached token if still valid (with 60-second buffer)
  if (tokenCache && tokenCache.expiresAt > now + 60000) {
    return tokenCache.token;
  }

  const config = getMpesaConfig();
  const credentials = Buffer.from(
    `${config.consumerKey}:${config.consumerSecret}`
  ).toString('base64');

  const apiUrl = getApiBaseUrl(config.environment);

  try {
    const response = await fetch(
      `${apiUrl}/oauth/v1/generate?grant_type=client_credentials`,
      {
        method: 'GET',
        headers: {
          Authorization: `Basic ${credentials}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(
        `Failed to get access token: ${response.status} ${error}`
      );
    }

    interface TokenResponse {
      access_token?: string;
      expires_in?: number;
    }
    const data = (await response.json()) as TokenResponse;

    if (!data.access_token) {
      throw new Error('No access token in response');
    }

    const expiresIn = (data.expires_in || 3600) * 1000; // Convert to ms
    tokenCache = {
      token: data.access_token,
      expiresAt: now + expiresIn,
    };

    return data.access_token;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown error getting token';
    console.error('[M-Pesa Auth Error]', message);
    throw error;
  }
}

/**
 * Clear the token cache (useful for testing)
 */
export function clearTokenCache(): void {
  tokenCache = null;
}
