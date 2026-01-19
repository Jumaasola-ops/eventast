import admin from 'firebase-admin';

// Initialize Firebase Admin SDK only once, only on server
let auth: admin.auth.Auth;
let db: admin.firestore.Firestore;

if (typeof window === 'undefined' && !admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
  } catch (error) {
    // Firebase already initialized or environment variables missing
    console.warn('Firebase Admin initialization skipped:', error instanceof Error ? error.message : 'Unknown error');
  }
}

if (admin.apps.length > 0) {
  auth = admin.auth();
  db = admin.firestore();
} else {
  // Provide placeholder objects for build-time
  auth = {} as admin.auth.Auth;
  db = {} as admin.firestore.Firestore;
}

export { auth, db, admin };
