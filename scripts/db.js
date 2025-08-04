// scripts/db.js

const DB_NAME = 'AliMobileDB';
const DB_VERSION = 1;
const STORES = ['products', 'customers', 'expenses', 'invoices'];

let db;

function openDB() {
  return new Promise((resolve, reject) => {
    if (db) {
      return resolve(db);
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error('Database error:', event.target.error);
      reject('Database error');
    };

    request.onsuccess = (event) => {
      db = event.target.result;
      console.log('Database opened successfully');
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      STORES.forEach(storeName => {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
        }
      });
    };
  });
}

function getFromDB(storeName) {
  return new Promise(async (resolve, reject) => {
    const db = await openDB();
    const transaction = db.transaction(storeName, 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.getAll();

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = (event) => {
      console.error(`Error fetching from ${storeName}:`, event.target.error);
      reject(`Error fetching from ${storeName}`);
    };
  });
}

function addToDB(storeName, data) {
  return new Promise(async (resolve, reject) => {
    const db = await openDB();
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    // Overwrite if exists, add if not
    const request = store.put(data);

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = (event) => {
      console.error(`Error adding to ${storeName}:`, event.target.error);
      reject(`Error adding to ${storeName}`);
    };
  });
}

function deleteFromDB(storeName, id) {
  return new Promise(async (resolve, reject) => {
    const db = await openDB();
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.delete(id);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = (event) => {
      console.error(`Error deleting from ${storeName}:`, event.target.error);
      reject(`Error deleting from ${storeName}`);
    };
  });
}

function clearDB(storeName) {
    return new Promise(async (resolve, reject) => {
        const db = await openDB();
        const transaction = db.transaction(storeName, 'readwrite');
        const store = transaction.objectStore(storeName);
        const request = store.clear();

        request.onsuccess = () => resolve();
        request.onerror = (event) => reject(`Error clearing ${storeName}:`, event.target.error);
    });
}