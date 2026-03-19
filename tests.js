#!/usr/bin/env node

import('dotenv/config.js');

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';

const _tests = [];
let passed = 0;
let failed = 0;

// Helper function to test endpoints
async function testEndpoint(name, method, endpoint, body = null) {
  try {
    console.log(`\n🧪 Testing: ${name}`);
    console.log(`   ${method} ${endpoint}`);
    
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    
    if (body) {
      options.body = JSON.stringify(body);
    }
    
    const response = await fetch(`${BASE_URL}${endpoint}`, options);
    const data = await response.json();
    
    console.log(`   Status: ${response.status}`);
    console.log(`   Response:`, JSON.stringify(data, null, 2));
    
    if (response.ok) {
      passed++;
      console.log(`   ✅ PASS`);
    } else {
      failed++;
      console.log(`   ❌ FAIL`);
    }
  } catch (error) {
    failed++;
    console.log(`   ❌ ERROR: ${error.message}`);
  }
}

(async () => {
  console.log('🚀 Running Integration Tests\n');
  console.log(`Base URL: ${BASE_URL}\n`);
  
  // 1. M-Pesa Tests
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📱 M-PESA PAYMENT TESTS');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  await testEndpoint(
    'M-Pesa STK Push (Initiate Payment)',
    'POST',
    '/api/payments/mpesa/stk-push',
    {
      phoneNumber: '254712345678',
      amount: 1000,
      eventId: 'test-event-123',
      email: 'test@example.com',
    }
  );
  
  // 2. Support Tickets Tests
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🎫 SUPPORT TICKETS TESTS');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  await testEndpoint(
    'Create Support Ticket',
    'POST',
    '/api/support/tickets',
    {
      name: 'Test User',
      email: 'test@example.com',
      subject: 'Payment Issue',
      description: 'Unable to complete payment',
    }
  );
  
  await testEndpoint(
    'Get Support Tickets',
    'GET',
    '/api/support/tickets'
  );
  
  // 3. Email Tests
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✉️  EMAIL TESTS');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  await testEndpoint(
    'Send Test Email',
    'POST',
    '/api/email/send',
    {
      to: 'test@example.com',
      subject: 'Test Email',
      type: 'test',
    }
  );
  
  // 4. User Sync Test (Bonus)
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('👤 USER SYNC TEST');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  await testEndpoint(
    'Sync User (by email)',
    'POST',
    '/api/users/sync',
    {
      email: 'testuser@example.com',
      name: 'Test User',
      externalId: 'ext-123',
      imageUrl: 'https://example.com/image.jpg',
    }
  );
  
  // Summary
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📊 TEST SUMMARY');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`📈 Total:  ${passed + failed}`);
  console.log(`Success Rate: ${Math.round((passed / (passed + failed)) * 100)}%\n`);
  
  process.exit(failed > 0 ? 1 : 0);
})();
