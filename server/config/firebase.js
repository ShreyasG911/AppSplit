import admin from 'firebase-admin';
import dotenv from 'dotenv';
dotenv.config();

// Note: You must provide a valid FIREBASE_SERVICE_ACCOUNT base64 string or JSON file path in .env
try {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const serviceAccount = JSON.parse(
      Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT, 'base64').toString('utf8')
    );
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    console.log('Firebase Admin initialized');
  } else {
    console.warn('Firebase Admin not initialized: Missing FIREBASE_SERVICE_ACCOUNT in .env');
  }
} catch (error) {
  console.error('Firebase Admin initialization failed:', error.message);
}

export default admin;
