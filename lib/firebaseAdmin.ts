import admin from 'firebase-admin';

// Initialize Firebase Admin SDK only once, only on server
let auth: admin.auth.Auth;
let db: admin.firestore.Firestore;
let isInitialized = false;

if (typeof window === 'undefined' && !admin.apps.length) {
  try {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY;

    if (!projectId || !clientEmail || !privateKey) {
      console.warn(
        '[Firebase Admin] Missing credentials. Required env variables:\n' +
        `  FIREBASE_PROJECT_ID: ${projectId ? '✓' : '✗'}\n` +
        `  FIREBASE_CLIENT_EMAIL: ${clientEmail ? '✓' : '✗'}\n` +
        `  FIREBASE_PRIVATE_KEY: ${privateKey ? '✓' : '✗'}\n` +
        'Get these from Firebase Console → Project Settings → Service Accounts → Generate New Private Key'
      );
      throw new Error('Firebase Admin SDK credentials incomplete');
    }

    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey: privateKey.replace(/\\n/g, '\n'),
      }),
    });
    isInitialized = true;
  } catch (error) {
    console.error(
      '[Firebase Admin] Initialization failed:',
      error instanceof Error ? error.message : 'Unknown error'
    );
  }
}

if (isInitialized && admin.apps.length > 0) {
  auth = admin.auth();
  db = admin.firestore();
} else {
  // Return proxy objects that throw helpful errors when used
  auth = new Proxy({} as admin.auth.Auth, {
    get: () => {
      throw new Error(
        'Firebase Admin Auth not initialized. Please set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in .env.local'
      );
    },
  });
  db = new Proxy({} as admin.firestore.Firestore, {
    get: () => {
      throw new Error(
        'Firebase Admin Firestore not initialized. Please set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in .env.local'
      );
    },
  });
}

export { auth, db, admin, isInitialized };
