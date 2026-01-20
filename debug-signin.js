#!/usr/bin/env node

/**
 * Debug script to test Firebase signin flow
 */

// Test credentials
const testEmail = 'test@example.com'; // Change this to your test email
const testPassword = 'TestPassword123!'; // Change this to your password

async function testSignin() {
  console.log('🧪 Testing Firebase Signin Flow...\n');
  
  const data = JSON.stringify({
    email: testEmail,
    password: testPassword,
  });

  console.log(`📧 Testing signin with:`);
  console.log(`   Email: ${testEmail}`);
  console.log(`   Password: ${testPassword}\n`);

  try {
    const res = await fetch('http://localhost:3001/api/auth/signin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: data,
    });

    const responseData = await res.text();
    
    console.log(`📊 Response Status: ${res.status}`);
    console.log(`📊 Response Headers:`, Object.fromEntries(res.headers.entries()));
    console.log(`📊 Response Body:`, responseData);
    
    if (res.status === 200) {
      console.log('\n✅ Signin successful!');
    } else {
      console.log('\n❌ Signin failed!');
      try {
        const error = JSON.parse(responseData);
        console.log('Error details:', error);
      } catch {
        console.log('Raw response:', responseData);
      }
    }
  } catch (error) {
    console.error('Request error:', error);
  }
}

testSignin();
