import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCBTOI5iN9A7Y2Ov6IpI8MsuLbmcuz_i-Y",
  authDomain: "pg-management-fa485.firebaseapp.com",
  projectId: "pg-management-fa485",
  storageBucket: "pg-management-fa485.firebasestorage.app",
  messagingSenderId: "381832290696",
  appId: "1:381832290696:web:0de6a791d73adf8f0b5a3d"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);   // 🔥 REAL DATABASE
