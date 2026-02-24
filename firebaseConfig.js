import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDFASjw4EJXJS7ir7oaz0PB7lPcaLf23b8",
    authDomain: "retailmobileapp-1f620.firebaseapp.com",
    projectId: "retailmobileapp-1f620",
    storageBucket: "retailmobileapp-1f620.firebasestorage.app",
    messagingSenderId: "225054425551",
    appId: "1:225054425551:web:ab53841d2ec754f20392ba"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
