import { DB_NAME, DB_STORES, DB_VERSION, ErrorMessages } from '@padivu/shared';

let dbPromise: Promise<IDBDatabase> | null = null;
let activeDatabase: IDBDatabase | null = null;

function upgradeDatabase(db: IDBDatabase): void {
  if (!db.objectStoreNames.contains(DB_STORES.RECORDINGS)) {
    const store = db.createObjectStore(DB_STORES.RECORDINGS, { keyPath: 'id' });
    store.createIndex('createdAt', 'createdAt', { unique: false });
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error(ErrorMessages.STORAGE_UNAVAILABLE));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(request.error ?? new Error(ErrorMessages.STORAGE_UNAVAILABLE));
    };

    request.onblocked = () => {
      reject(new Error('Database upgrade blocked. Close other Padivu tabs and try again.'));
    };

    request.onupgradeneeded = () => {
      upgradeDatabase(request.result);
    };

    request.onsuccess = () => {
      activeDatabase = request.result;
      resolve(request.result);
    };
  });
}

export function getDatabase(): Promise<IDBDatabase> {
  dbPromise ??= openDatabase();
  return dbPromise;
}

export function resetDatabaseConnection(): void {
  if (activeDatabase) {
    activeDatabase.close();
    activeDatabase = null;
  }
  dbPromise = null;
}

export async function deleteDatabase(): Promise<void> {
  resetDatabaseConnection();

  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => {
      resolve();
    };
    request.onerror = () => {
      reject(request.error ?? new Error(ErrorMessages.STORAGE_UNAVAILABLE));
    };
    request.onblocked = () => {
      reject(new Error('Database deletion blocked. Close other Padivu tabs and try again.'));
    };
  });
}
