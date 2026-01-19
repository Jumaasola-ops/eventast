/**
 * Sample M-Pesa Callback Payloads
 * These are the actual JSON structures Safaricom sends to your callback endpoint
 */

/**
 * ✅ SUCCESSFUL PAYMENT
 * ResultCode: 0 = Success
 */
export const SUCCESSFUL_CALLBACK = {
  Body: {
    stkCallback: {
      MerchantRequestID: "1234567-1234567-123456",
      CheckoutRequestID: "ws_co_011220241234567890",
      ResultCode: 0,
      ResultDesc: "The service request is processed successfully.",
      CallbackMetadata: {
        Item: [
          {
            Name: "Amount",
            Value: 500,
          },
          {
            Name: "MpesaReceiptNumber",
            Value: "SGJ61H16QD",
          },
          {
            Name: "TransactionDate",
            Value: 20231201120000,
          },
          {
            Name: "PhoneNumber",
            Value: 254712345678,
          },
        ],
      },
    },
  },
};

/**
 * ❌ USER CANCELLED
 * ResultCode: 1032 = User cancelled the transaction
 */
export const CANCELLED_CALLBACK = {
  Body: {
    stkCallback: {
      MerchantRequestID: "1234567-1234567-123456",
      CheckoutRequestID: "ws_co_011220241234567890",
      ResultCode: 1032,
      ResultDesc: "Request cancelled by user.",
      CallbackMetadata: {
        Item: [],
      },
    },
  },
};

/**
 * ❌ TIMEOUT
 * ResultCode: 1001 = Request timeout
 */
export const TIMEOUT_CALLBACK = {
  Body: {
    stkCallback: {
      MerchantRequestID: "1234567-1234567-123456",
      CheckoutRequestID: "ws_co_011220241234567890",
      ResultCode: 1001,
      ResultDesc: "Request timeout.",
      CallbackMetadata: {
        Item: [],
      },
    },
  },
};

/**
 * ❌ INSUFFICIENT BALANCE
 * ResultCode: 1025 = Insufficient balance
 */
export const INSUFFICIENT_BALANCE_CALLBACK = {
  Body: {
    stkCallback: {
      MerchantRequestID: "1234567-1234567-123456",
      CheckoutRequestID: "ws_co_011220241234567890",
      ResultCode: 1025,
      ResultDesc: "Insufficient balance.",
      CallbackMetadata: {
        Item: [],
      },
    },
  },
};

/**
 * RESULT CODE REFERENCE
 * 
 * 0     = Success - Transaction completed
 * 1001  = Request timeout
 * 1002  = Batch processing timeout
 * 1025  = Insufficient balance
 * 1032  = User cancelled the transaction
 * 1 (or other) = General error
 */

/**
 * TESTING CALLBACKS
 * 
 * In Safaricom Daraja Portal:
 * 1. Go to Tools → STK Push Simulator
 * 2. Enter your checkoutRequestId from the API response
 * 3. Click simulate (can choose success/failure)
 * 4. Callback will be sent to your MPESA_CALLBACK_URL
 * 
 * OR manually test with curl:
 * 
 * curl -X POST http://localhost:3000/backend/payments/webhook/mpesa \
 *   -H "Content-Type: application/json" \
 *   -d '{
 *     "Body": {
 *       "stkCallback": {
 *         "MerchantRequestID": "1234567-1234567-123456",
 *         "CheckoutRequestID": "ws_co_011220241234567890",
 *         "ResultCode": 0,
 *         "ResultDesc": "The service request is processed successfully.",
 *         "CallbackMetadata": {
 *           "Item": [
 *             {"Name": "Amount", "Value": 500},
 *             {"Name": "MpesaReceiptNumber", "Value": "SGJ61H16QD"},
 *             {"Name": "TransactionDate", "Value": 20231201120000},
 *             {"Name": "PhoneNumber", "Value": 254712345678}
 *           ]
 *         }
 *       }
 *     }
 *   }'
 */

/**
 * FLOW DIAGRAM
 * 
 * Customer              Your API          Safaricom
 *    |                     |                   |
 *    |-- Initiate Req ----->| (STK Push API)   |
 *    |                     |----Authenticate-->|
 *    |                     |<---Access Token---|
 *    |                     |-----STK Request-->|
 *    |<-- Prompt Phone ----|<--Response--------|
 *    |                     |                   |
 *    |-- Enter PIN ------->|                   |
 *    |                     |-- Process ------->|
 *    |                     |<-- Result --------|
 *    |                     |<-- Callback ------|
 *    |                     |-- Store PAID -----|
 *    |                     |-- Confirm Booking |
 *    |                     |-- Send Email ---->|
 *    |<-- Ticket Email ----|                   |
 * 
 */
