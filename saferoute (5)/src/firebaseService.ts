import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  collection, 
  query, 
  where,
  onSnapshot
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User as FirebaseUser,
  signInAnonymously
} from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { UserSettings, EmergencyContact, TripLog, SafetyReport, SafeSpot } from './types';

// Authentication helper using Google Login
export async function loginWithGoogle() {
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error) {
    console.error('Authenticating via Google failed:', error);
    throw error;
  }
}

// Anonymous access backup
export async function loginAnonymously() {
  try {
    const result = await signInAnonymously(auth);
    return result.user;
  } catch (error) {
    console.error('Anonymous auth failed:', error);
    throw error;
  }
}

// Log out
export async function logoutUser() {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Auth SignOut Failure:', error);
    throw error;
  }
}

// -------------------------------------------------------------
// USER SETTINGS SUITE
// -------------------------------------------------------------
export async function fetchUserSettings(uid: string): Promise<UserSettings | null> {
  const path = `users/${uid}`;
  try {
    const docRef = doc(db, 'users', uid);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as UserSettings;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    return null;
  }
}

export async function saveUserSettings(uid: string, settings: UserSettings): Promise<void> {
  const path = `users/${uid}`;
  try {
    const docRef = doc(db, 'users', uid);
    await setDoc(docRef, settings, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// -------------------------------------------------------------
// EMERGENCY CONTACTS SUITE
// -------------------------------------------------------------
export async function fetchEmergencyContacts(uid: string): Promise<EmergencyContact[]> {
  const path = `users/${uid}/contacts`;
  try {
    const colRef = collection(db, 'users', uid, 'contacts');
    const snap = await getDocs(colRef);
    const result: EmergencyContact[] = [];
    snap.forEach((d) => {
      result.push(d.data() as EmergencyContact);
    });
    return result;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    return [];
  }
}

export async function saveEmergencyContact(uid: string, contact: EmergencyContact): Promise<void> {
  const path = `users/${uid}/contacts/${contact.id}`;
  try {
    const docRef = doc(db, 'users', uid, 'contacts', contact.id);
    await setDoc(docRef, contact);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeEmergencyContact(uid: string, contactId: string): Promise<void> {
  const path = `users/${uid}/contacts/${contactId}`;
  try {
    const docRef = doc(db, 'users', uid, 'contacts', contactId);
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// -------------------------------------------------------------
// TRIP LOGS SUITE
// -------------------------------------------------------------
export async function fetchTripLogs(uid: string): Promise<TripLog[]> {
  const path = `users/${uid}/triplogs`;
  try {
    const colRef = collection(db, 'users', uid, 'triplogs');
    const snap = await getDocs(colRef);
    const result: TripLog[] = [];
    snap.forEach((d) => {
      result.push(d.data() as TripLog);
    });
    return result;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    return [];
  }
}

export async function saveTripLog(uid: string, log: TripLog): Promise<void> {
  const path = `users/${uid}/triplogs/${log.id}`;
  try {
    const docRef = doc(db, 'users', uid, 'triplogs', log.id);
    await setDoc(docRef, log);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function clearAllTripLogs(uid: string): Promise<void> {
  const path = `users/${uid}/triplogs`;
  try {
    const colRef = collection(db, 'users', uid, 'triplogs');
    const snap = await getDocs(colRef);
    const batchPromises: Promise<void>[] = [];
    snap.forEach((d) => {
      batchPromises.push(deleteDoc(doc(db, 'users', uid, 'triplogs', d.id)));
    });
    await Promise.all(batchPromises);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// -------------------------------------------------------------
// SAFETY COMMUNITY REPORTS SUITE (Live OnSnapshot and standard CRUD)
// -------------------------------------------------------------
export function streamSafetyReports(callback: (reports: SafetyReport[]) => void) {
  const path = 'reports';
  const colRef = collection(db, 'reports');
  return onSnapshot(colRef, (snap) => {
    const result: SafetyReport[] = [];
    snap.forEach((d) => {
      result.push(d.data() as SafetyReport);
    });
    callback(result);
  }, (err) => {
    handleFirestoreError(err, OperationType.GET, path);
  });
}

export async function fetchSafetyReportsDirectly(): Promise<SafetyReport[]> {
  const path = 'reports';
  try {
    const colRef = collection(db, 'reports');
    const snap = await getDocs(colRef);
    const result: SafetyReport[] = [];
    snap.forEach((d) => {
      result.push(d.data() as SafetyReport);
    });
    return result;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    return [];
  }
}

export async function saveSafetyReport(report: SafetyReport): Promise<void> {
  const path = `reports/${report.id}`;
  try {
    const docRef = doc(db, 'reports', report.id);
    await setDoc(docRef, report);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateReportUpvotes(reportId: string, currentUpvotes: number): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    const docRef = doc(db, 'reports', reportId);
    await updateDoc(docRef, { upvotes: currentUpvotes + 1 });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeSafetyReport(reportId: string): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    const docRef = doc(db, 'reports', reportId);
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// -------------------------------------------------------------
// NEIGHBORHOOD SAFE SPOTS SUITE
// -------------------------------------------------------------
export async function fetchSafeSpots(): Promise<SafeSpot[]> {
  const path = 'safespots';
  try {
    const colRef = collection(db, 'safespots');
    const snap = await getDocs(colRef);
    const result: SafeSpot[] = [];
    snap.forEach((d) => {
      result.push(d.data() as SafeSpot);
    });
    return result;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    return [];
  }
}

export async function seedInitialSafeSpotsIfNeeded(defaults: SafeSpot[]): Promise<void> {
  const path = 'safespots';
  let snap;
  try {
    const colRef = collection(db, 'safespots');
    snap = await getDocs(colRef);
  } catch (err) {
    // Correct operation type reporting of read snapshot
    handleFirestoreError(err, OperationType.GET, path);
    return;
  }

  if (snap && snap.empty) {
    if (!auth.currentUser) {
      console.log('Database empty, but guest user cannot write or seed.');
      return;
    }
    console.log('Database empty: Seeding predefined secure safe shelters.');
    for (const spot of defaults) {
      try {
        await setDoc(doc(db, 'safespots', spot.id), spot);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `safespots/${spot.id}`);
      }
    }
  }
}

export async function saveSafeSpot(spot: SafeSpot): Promise<void> {
  const path = `safespots/${spot.id}`;
  try {
    const docRef = doc(db, 'safespots', spot.id);
    await setDoc(docRef, spot);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
