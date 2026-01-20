#!/usr/bin/env node

/**
 * Authentication Flow Testing Script
 * Tests Firebase signup and signin endpoints
 */

const BASE_URL = 'http://localhost:3000';

// Test data
const testUser = {
  firstName: 'Test',
  lastName: 'User',
  email: `testuser_${Date.now()}@test.com`,
  company: 'Test Company',
  phone: '+254712345678',
  password: 'SecurePass123!@#',
};

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[36m',
};

async function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testSignup() {
  try {
    await log('\n📝 Testing SIGNUP endpoint...', 'blue');

    const response = await fetch(`${BASE_URL}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser),
    });

    const data = await response.json();

    if (response.status === 201) {
      await log(`✅ Signup successful!`, 'green');
      await log(`   Status: ${response.status}`, 'green');
      await log(`   User ID: ${data.user?.uid}`, 'green');
      await log(`   Email: ${data.user?.email}`, 'green');
      return data.user;
    } else if (response.status === 409) {
      await log(`⚠️  Email already exists (expected if running test twice)`, 'yellow');
      // Try with different email
      testUser.email = `testuser_${Date.now() + Math.random()}@test.com`;
      return await testSignup();
    } else {
      await log(`❌ Signup failed!`, 'red');
      await log(`   Status: ${response.status}`, 'red');
      await log(`   Error: ${data.error}`, 'red');
      return null;
    }
  } catch (error) {
    await log(`❌ Signup error: ${error.message}`, 'red');
    return null;
  }
}

async function testSignin() {
  try {
    await log('\n🔐 Testing SIGNIN endpoint...', 'blue');

    const response = await fetch(`${BASE_URL}/api/auth/signin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testUser.email,
        password: testUser.password,
      }),
    });

    const data = await response.json();

    if (response.status === 200) {
      await log(`✅ Signin successful!`, 'green');
      await log(`   Status: ${response.status}`, 'green');
      await log(`   User Email: ${data.user?.userEmail}`, 'green');
      await log(`   Token: ${data.token?.substring(0, 30)}...`, 'green');
      await log(`   Cookies Set: HttpOnly=${response.headers.get('set-cookie') ? 'Yes' : 'No'}`, 'green');
      return data.user;
    } else {
      await log(`❌ Signin failed!`, 'red');
      await log(`   Status: ${response.status}`, 'red');
      await log(`   Error: ${data.error}`, 'red');
      return null;
    }
  } catch (error) {
    await log(`❌ Signin error: ${error.message}`, 'red');
    return null;
  }
}

async function testWeakPassword() {
  try {
    await log('\n🔒 Testing WEAK PASSWORD validation...', 'blue');

    const response = await fetch(`${BASE_URL}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...testUser,
        password: 'weak', // Too short, no special chars
        email: `weak_${Date.now()}@test.com`,
      }),
    });

    const data = await response.json();

    if (response.status === 400) {
      await log(`✅ Weak password correctly rejected!`, 'green');
      await log(`   Status: ${response.status}`, 'green');
      await log(`   Error: ${data.error}`, 'green');
    } else {
      await log(`❌ Weak password was not rejected!`, 'red');
      await log(`   Status: ${response.status}`, 'red');
    }
  } catch (error) {
    await log(`❌ Weak password test error: ${error.message}`, 'red');
  }
}

async function testInvalidEmail() {
  try {
    await log('\n✉️  Testing INVALID EMAIL validation...', 'blue');

    const response = await fetch(`${BASE_URL}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...testUser,
        email: 'not-an-email',
      }),
    });

    const data = await response.json();

    if (response.status === 400) {
      await log(`✅ Invalid email correctly rejected!`, 'green');
      await log(`   Status: ${response.status}`, 'green');
      await log(`   Error: ${data.error}`, 'green');
    } else {
      await log(`❌ Invalid email was not rejected!`, 'red');
      await log(`   Status: ${response.status}`, 'red');
    }
  } catch (error) {
    await log(`❌ Invalid email test error: ${error.message}`, 'red');
  }
}

async function runTests() {
  await log('═══════════════════════════════════════════════════════', 'yellow');
  await log('        🔥 FIREBASE AUTHENTICATION TEST SUITE 🔥', 'yellow');
  await log('═══════════════════════════════════════════════════════', 'yellow');

  await log('\nℹ️  Test User Details:', 'blue');
  await log(`   Email: ${testUser.email}`, 'blue');
  await log(`   Password: ${testUser.password}`, 'blue');
  await log(`   Name: ${testUser.firstName} ${testUser.lastName}`, 'blue');

  // Run tests
  const signedUpUser = await testSignup();
  await new Promise(r => setTimeout(r, 1000)); // Wait for Firebase to process

  if (signedUpUser) {
    await testSignin();
  }

  // Validation tests
  await testWeakPassword();
  await testInvalidEmail();

  await log('\n═══════════════════════════════════════════════════════', 'yellow');
  await log('✨ Test suite completed!', 'yellow');
  await log('═══════════════════════════════════════════════════════\n', 'yellow');
}

// Run tests
runTests().catch(console.error);
