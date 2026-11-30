const DB_NAME = "yomi-library";
const DB_VERSION = 1;
const STORE = "titles";

let databasePromise;

function openDatabase() {
  if (!("indexedDB" in window)) {
    return Promise.reject(new Error("IndexedDB is unavailable in this browser."));
  }
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: "id" });
          store.createIndex("title", "title", { unique: false });
          store.createIndex("status", "status", { unique: false });
          store.createIndex("type", "type", { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        databasePromise = undefined;
        reject(request.error || new Error("Could not open the library database."));
      };
      request.onblocked = () => {
        databasePromise = undefined;
        reject(new Error("The library database is blocked by another open tab. Close other Sekai tabs and retry."));
      };
    });
  }
  return databasePromise;
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("The database request failed."));
  });
}

function writeResult(db, operation) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, "readwrite");
    const request = operation(transaction.objectStore(STORE));
    let result;
    request.onsuccess = () => { result = request.result; };
    request.onerror = () => reject(request.error || new Error("The database write failed."));
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error || new Error("The database transaction failed."));
    transaction.onabort = () => reject(transaction.error || new Error("The database transaction was cancelled."));
  });
}

export async function getAllTitles() {
  const db = await openDatabase();
  return requestResult(db.transaction(STORE, "readonly").objectStore(STORE).getAll());
}

export async function getTitle(id) {
  const db = await openDatabase();
  return requestResult(db.transaction(STORE, "readonly").objectStore(STORE).get(id));
}

export async function saveTitle(title) {
  const db = await openDatabase();
  return writeResult(db, (store) => store.put(title));
}

export async function saveTitles(titles) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, "readwrite");
    const store = transaction.objectStore(STORE);
    titles.forEach((title) => store.put(title));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Could not save imported titles."));
    transaction.onabort = () => reject(transaction.error || new Error("Import was cancelled by the database."));
  });
}

export async function replaceTitles(titles) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, "readwrite");
    const store = transaction.objectStore(STORE);
    store.clear();
    titles.forEach((title) => store.put(title));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Could not replace the library."));
    transaction.onabort = () => reject(transaction.error || new Error("Replacing the library was cancelled by the database."));
  });
}

export async function deleteTitle(id) {
  const db = await openDatabase();
  return writeResult(db, (store) => store.delete(id));
}

export async function clearTitles() {
  const db = await openDatabase();
  return writeResult(db, (store) => store.clear());
}
