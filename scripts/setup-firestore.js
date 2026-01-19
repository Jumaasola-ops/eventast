/**
 * Firestore Schema Setup Script
 * Run this once to create necessary collections and indexes
 * Usage: node scripts/setup-firestore.js
 */

import admin from 'firebase-admin';
import dotenv from 'dotenv';

dotenv.config();

// Initialize Firebase Admin
const serviceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
};

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

async function setupFirestore() {
  try {
    console.log('🔥 Setting up Firestore schema...\n');

    // Create users collection sample document
    console.log('📝 Creating users collection...');
    await db.collection('users').doc('_sample').set({
      uid: 'user_id',
      email: 'organizer@example.com',
      name: 'John Doe',
      firstName: 'John',
      lastName: 'Doe',
      company: 'Event Company Ltd',
      phone: '+1234567890',
      accountType: 'organizer',
      createdAt: admin.firestore.Timestamp.now(),
      updatedAt: admin.firestore.Timestamp.now(),
      lastLogin: admin.firestore.Timestamp.now(),
      emailVerified: false,
      twoFactorEnabled: false,
      status: 'active',
    });
    console.log('✅ Users collection created\n');

    // Create audit_logs collection
    console.log('📝 Creating audit_logs collection...');
    await db.collection('audit_logs').doc('_sample').set({
      userId: 'user_id',
      action: 'signin',
      timestamp: admin.firestore.Timestamp.now(),
      ipAddress: '192.168.1.1',
      userAgent: 'Mozilla/5.0...',
      status: 'success',
      details: {},
    });
    console.log('✅ Audit logs collection created\n');

    // Create security_alerts collection
    console.log('📝 Creating security_alerts collection...');
    await db.collection('security_alerts').doc('_sample').set({
      userId: 'user_id',
      type: 'multiple_failed_attempts',
      severity: 'high',
      timestamp: admin.firestore.Timestamp.now(),
      ipAddress: '192.168.1.1',
      details: {},
      acknowledged: false,
    });
    console.log('✅ Security alerts collection created\n');

    // Create sessions collection
    console.log('📝 Creating sessions collection...');
    await db.collection('sessions').doc('_sample').set({
      userId: 'user_id',
      token: 'jwt_token_hash',
      ipAddress: '192.168.1.1',
      userAgent: 'Mozilla/5.0...',
      createdAt: admin.firestore.Timestamp.now(),
      expiresAt: admin.firestore.Timestamp.fromDate(
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      ),
      isActive: true,
    });
    console.log('✅ Sessions collection created\n');

    console.log('🎉 Firestore setup complete!');
    console.log('\n⚠️  Remember to:');
    console.log('1. Delete _sample documents from Firestore');
    console.log('2. Apply Firestore security rules');
    console.log('3. Set up Firestore indexes (if needed)');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error setting up Firestore:', error);
    process.exit(1);
  }
}

setupFirestore();
