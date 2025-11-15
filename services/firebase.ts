import { initializeApp } from 'firebase/app';
import { getFirestore, collection, CollectionReference, DocumentData } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import type { Product, Invoice, User } from '../types';

// These would be populated by the environment in a real scenario.
// For this single-file app, we'll use placeholder values if the globals aren't set.
const fallbackApiKey = "your-fallback-api-key";
const firebaseConfig = (window as any).__firebase_config || {
  apiKey: fallbackApiKey,
  authDomain: "your-fallback-auth-domain",
  projectId: "your-fallback-project-id",
  storageBucket: "your-fallback-storage-bucket",
  messagingSenderId: "your-fallback-messaging-sender-id",
  appId: "your-fallback-app-id"
};

export const isFirebaseConfigured = firebaseConfig.apiKey !== fallbackApiKey;

const appId = (window as any).__app_id || "default_app";

export const firebaseApp = initializeApp(firebaseConfig);
export const db = getFirestore(firebaseApp);
export const auth = getAuth(firebaseApp);

const getCollectionPath = (collectionName: string) => `/artifacts/${appId}/public/data/${collectionName}`;

// Type-safe collection references
export const productsCollection = collection(db, getCollectionPath('products')) as CollectionReference<Product>;
export const invoicesCollection = collection(db, getCollectionPath('invoices')) as CollectionReference<Invoice>;
export const usersCollection = collection(db, getCollectionPath('users')) as CollectionReference<User>;