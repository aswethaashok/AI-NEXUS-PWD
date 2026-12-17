
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBBqX_tyrD5l_SwToVH3PQ2PDeCv6TKYHM",
  authDomain: "ai-nexus-pwd.firebaseapp.com",
  projectId: "ai-nexus-pwd",
  storageBucket: "ai-nexus-pwd.firebasestorage.app",
  messagingSenderId: "634350911092",
  appId: "1:634350911092:web:6a58d94cace65ba19b1b21"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export default app;
