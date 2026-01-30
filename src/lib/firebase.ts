// Import the functions you need from the SDKs you need
import { initializeApp, getApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  "projectId": "simored",
  "appId": "1:860748008550:web:cbbcd5c5d36fdcfe45f1a7",
  "storageBucket": "simored.appspot.com",
  "apiKey": "AIzaSyCkUU86XKIkjfYdWd9RsZgBkwPnRL-J6-4",
  "authDomain": "simored.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "860748008550"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
