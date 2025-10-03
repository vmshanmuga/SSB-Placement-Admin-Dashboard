// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD86sq_3NKLZ35J3CXJzYL3J9pdV26p-e4",
  authDomain: "ssb-admin-placement-dashboard.firebaseapp.com",
  projectId: "ssb-admin-placement-dashboard",
  storageBucket: "ssb-admin-placement-dashboard.firebasestorage.app",
  messagingSenderId: "745809821893",
  appId: "1:745809821893:web:13334931e665025a6230ac",
  measurementId: "G-9VKRTJ66L4"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Initialize Analytics (only in browser environment)
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;

export default app;