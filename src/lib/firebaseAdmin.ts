import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

let cachedDb: Firestore | null = null;

export function getAdminFirestore(): Firestore | null {
  try {
    if (cachedDb) return cachedDb;
    const app =
      getApps().length > 0
        ? getApps()[0]
        : initializeApp({ projectId: firebaseConfig.projectId });
    cachedDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    return cachedDb;
  } catch {
    return null;
  }
}
