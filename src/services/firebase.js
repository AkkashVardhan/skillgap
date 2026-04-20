import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDyVOi8yXgegetUnCpm6EZPbYs82fNv3cQ",
  authDomain: "skillgap-800dc.firebaseapp.com",
  projectId: "skillgap-800dc",
  storageBucket: "skillgap-800dc.firebasestorage.app",
  messagingSenderId: "353806082481",
  appId: "1:353806082481:web:1c35dcb5a11dccc1181d90",
  measurementId: "G-2YYNW62FPE"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);