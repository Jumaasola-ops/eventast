#!/usr/bin/env node

/**
 * Complete auth flow test: signup then signin
 */

const testFirstName = 'Juma';
const testLastName = 'Asola';
const testEmail = 'jumaasola@gmail.com';
const testCompany = 'Event AST';
const testPassword = 'Kisumu@20222'; // 12+ chars required

async function testAuthFlow() {
  console.log('🧪 Complete Auth Flow Test\n');
  console.log('📧 Test Credentials:');
  console.log(`   Email: ${testEmail}`);
  console.log(`   Password: ${testPassword}`);
  console.log(`   Name: ${testFirstName} ${testLastName}\n`);

  try {
    // Step 1: Signup
    console.log('Step 1️⃣ : Testing Signup...');
    const signupRes = await fetch('http://localhost:3001/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: testFirstName,
        lastName: testLastName,
        email: testEmail,
        company: testCompany,
        phone: '1234567890',
        password: testPassword,
      }),
    });

    const signupData = await signupRes.text();
    console.log(`   Status: ${signupRes.status}`);
    console.log(`   Response: ${signupData}\n`);

    if (signupRes.status === 201) {
      console.log('✅ Signup successful!\n');
    } else {
      console.log('⚠️  Signup failed or already exists. Continuing to test signin...\n');
    }

    // Step 2: Signin
    console.log('Step 2️⃣ : Testing Signin...');
    const signinRes = await fetch('http://localhost:3001/api/auth/signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
      }),
    });

    const signinData = await signinRes.text();
    console.log(`   Status: ${signinRes.status}`);
    console.log(`   Response: ${signinData}\n`);

    if (signinRes.status === 200) {
      console.log('✅ Signin successful!\n');
      console.log('🎉 Complete Auth Flow Works!\n');
    } else {
      console.log('❌ Signin failed!\n');
      try {
        const error = JSON.parse(signinData);
        console.log('Error:', error);
      } catch {
        console.log('Raw response:', signinData);
      }
    }
  } catch (error) {
    console.error('🔴 Error:', error);
  }
}

testAuthFlow();
