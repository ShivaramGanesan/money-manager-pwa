// db.js

const DB_NAME = "budget_app";
const DB_VERSION = 10;

let dbInstance = null;

/* -----------------------------
   INIT DATABASE
------------------------------*/
function init() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {


      const db = event.target.result;

      // -------------------------
      // Transactions Table
      // -------------------------
      if (!db.objectStoreNames.contains("transactions")) {
        db.createObjectStore("transactions", {
          keyPath: "id"
        });
      }

      // -------------------------
      // Categories Table
      // -------------------------
      if (!db.objectStoreNames.contains("categories")) {
        db.createObjectStore("categories", {
          keyPath: "id"
        });
      }

      // -------------------------
      // Accounts Table
      // -------------------------
      if (!db.objectStoreNames.contains("accounts")) {
        db.createObjectStore("accounts", {
          keyPath: "id"
        });
      }

      // -------------------------
      // SyncEvents Table
      // -------------------------
      if (!db.objectStoreNames.contains("syncEvents")) {
        db.createObjectStore("syncEvents", {
          keyPath: "id"
        });
      }

      // -------------------------
      // Settings Table
      // -------------------------
      if (!db.objectStoreNames.contains("keyValue")) {
        const settingsStore = db.createObjectStore("keyValue", {
          keyPath: "key"
        });
      }

      if (!db.objectStoreNames.contains("alerts")) {
        const settingsStore = db.createObjectStore("alerts", {
          keyPath: "id"
        });
      }

      if (!db.objectStoreNames.contains("budgets")) {
        const settingsStore = db.createObjectStore("budgets", {
          keyPath: "id"
        });
      }
      
    };

    request.onsuccess = (event) => {
      dbInstance = event.target.result;
      resolve(true);
    };

    request.onerror = () => {
      console.error("IndexedDB open error:", event.target.error);
      reject(event.target.error);
    };
  });
}


//TODO - add atomicity

/* -----------------------------
   TRANSACTIONS
------------------------------*/

// Add / Update transaction
function addTransaction(tx) {
  return new Promise((resolve, reject) => {

    const store = dbInstance
      .transaction("transactions", "readwrite")
      .objectStore("transactions");

    const request = store.put(tx);

    request.onsuccess = function (event) {

      resolve(event);
    };

    request.onerror = () => reject("Failed to add transaction");
  });
}

function addAlert(alertData) {
  return new Promise((resolve, reject) => {

    const store = dbInstance
      .transaction("alerts", "readwrite")
      .objectStore("alerts");

    const request = store.put(alertData);

    request.onsuccess = function (event) {

      resolve(event);
    };

    request.onerror = () => reject("Failed to add transaction");
  });
}

function getAlerts() {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("alerts", "readonly")
      .objectStore("alerts");

    const request = store.getAll();

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject("Failed to fetch transactions");
  });
}

function deleteAlert(id) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("alerts", "readwrite")
      .objectStore("alerts");

    const request = store.delete(id);

    request.onsuccess = function (event) {

      resolve(event);
    };

    // request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to delete Alert");
  });
}

function deleteBudget(id) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("budgets", "readwrite")
      .objectStore("budgets");

    const request = store.delete(id);

    request.onsuccess = function (event) {

      resolve(event);
    };

    // request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to delete budget");
  });
}

function addBudget(budgetData) {
  return new Promise((resolve, reject) => {

    const store = dbInstance
      .transaction("budgets", "readwrite")
      .objectStore("budgets");

    const request = store.put(budgetData);

    request.onsuccess = function (event) {

      resolve(event);
    };

    request.onerror = () => reject("Failed to add transaction");
  });
}

function getBudgets() {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("budgets", "readonly")
      .objectStore("budgets");

    const request = store.getAll();

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject("Failed to fetch transactions");
  });
}


function editTransaction(tx) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("transactions", "readwrite")
      .objectStore("transactions");

    const request = store.put(tx);

    request.onsuccess = function (event) {

      resolve(event);
    };

    // request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to update transaction");
  });
}

// Get all transactions
function getAllTransactions() {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("transactions", "readonly")
      .objectStore("transactions");

    const request = store.getAll();

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject("Failed to fetch transactions");
  });
}

function getTransactionById(id) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("transactions", "readonly")
      .objectStore("transactions");

    const request = store.get(id);

    request.onsuccess = () => {
      resolve(request.result || null);
    };

    request.onerror = () => {
      reject("Failed to fetch transaction by id");
    };
  });
}

// Get transactions for a specific month
function getTransactionsByMonth(year, month) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("transactions", "readonly")
      .objectStore("transactions");

    const request = store.getAll();

    request.onsuccess = () => {
      const all = request.result || [];

      const filtered = all
        .filter(tx => {
          const d = new Date(tx.date);

          return (
            d.getFullYear() === year &&
            d.getMonth() === month
          );
        })
        .sort((a, b) => b.addedTime - a.addedTime); // Descending

      resolve(filtered);
    };

    request.onerror = () => reject("Failed to filter transactions");
  });
}

// Delete transaction
function deleteTransaction(id) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("transactions", "readwrite")
      .objectStore("transactions");

    const request = store.delete(id);

    request.onsuccess = function (event) {

      resolve(event);
    };

    // request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to delete transaction");
  });
}

function deleteAccount(id) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("accounts", "readwrite")
      .objectStore("accounts");

    const request = store.delete(id);

    request.onsuccess = function (event) {

      resolve(event);
    };

    // request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to delete account");
  });
}

function deleteCategory(id) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("categories", "readwrite")
      .objectStore("categories");

    const request = store.delete(id);

    request.onsuccess = function (event) {

      resolve(event);
    };

    // request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to delete category");
  });
}

/* -----------------------------
   CATEGORIES
------------------------------*/

// Add category
function addCategory(cat) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("categories", "readwrite")
      .objectStore("categories");

    const request = store.put(cat);

    request.onsuccess = function (event) {

      resolve(true);
    };

    // request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to add category");
  });
}

// Get categories
function getCategories() {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("categories", "readonly")
      .objectStore("categories");

    const request = store.getAll();

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject("Failed to fetch categories");
  });
}

/* -----------------------------
   ACCOUNTS
------------------------------*/

// Add account
function addAccount(acc) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("accounts", "readwrite")
      .objectStore("accounts");

    const request = store.put(acc);

    request.onsuccess = function (event) {
      resolve(true);
    };

    // request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to add account");
  });
}

// Get accounts
function getAccounts() {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("accounts", "readonly")
      .objectStore("accounts");

    const request = store.getAll();

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject("Failed to fetch accounts");
  });
}

function addSyncEvent(event) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("syncEvents", "readwrite")
      .objectStore("syncEvents");

    const request = store.put(event);

    request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to add sync event");
  });
}

function deleteEvent(id) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("syncEvents", "readwrite")
      .objectStore("syncEvents");

    const request = store.delete(id);

    request.onsuccess = function (event) {

      resolve(event);
    };

    // request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to delete sync event");
  });
}

function getUnsyncedEvents() {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("syncEvents", "readonly")
      .objectStore("syncEvents");

    const request = store.getAll();

    request.onsuccess = () => {
      resolve(request.result || []);
    };

    request.onerror = () => reject("Failed to fetch unsynced events");
  });
}

function markEventsSynced(eventIds) {
  return new Promise((resolve, reject) => {
    const tx = dbInstance.transaction("syncEvents", "readwrite");
    const store = tx.objectStore("syncEvents");

    let completed = 0;

    eventIds.forEach((id) => {
      const getReq = store.get(id);

      getReq.onsuccess = () => {
        const event = getReq.result;

        if (event) {
          event.synced = true;
          store.put(event);
        }

        completed++;

        if (completed === eventIds.length) {
          resolve(true);
        }
      };

      getReq.onerror = () => reject("Failed to mark events synced");
    });
  });
}


function deleteAllEvents() {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("syncEvents", "readwrite")
      .objectStore("syncEvents");

    const request = store.clear();

    request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to delete events");
  });
}

function getAllEvents() {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("syncEvents", "readonly")
      .objectStore("syncEvents");

    const request = store.getAll();

    request.onsuccess = () => {
      const events = request.result || [];

      events.sort((a, b) => a.timestamp - b.timestamp); // ascending
      // events.sort((a, b) => b.timestamp - a.timestamp); // descending

      resolve(events);
    };
    request.onerror = () => reject("Failed to fetch events");
  });
}

function setSetting(key, value) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("keyValue", "readwrite")
      .objectStore("keyValue");

    const request = store.put({
      key,
      value
    });

    request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to set setting");
  });
}

function getSetting(key) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("keyValue", "readonly")
      .objectStore("keyValue");

    const request = store.get(key);


    request.onsuccess = () => {
      resolve(request.result ? request.result.value : null);
    };

    request.onerror = () => reject(request.error);
  });
}

function getAllSettings() {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("keyValue", "readonly")
      .objectStore("keyValue");

    const request = store.getAll();

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject("Failed to fetch keyValue");
  });
}


/* -----------------------------
   EXPORT API (GLOBAL)
------------------------------*/
window.db = {
  init,

  // transactions
  addTransaction,
  editTransaction,
  getAllTransactions,
  getTransactionById,
  getTransactionsByMonth,
  deleteTransaction,

  // categories
  addCategory,
  getCategories,
  deleteCategory,

  // accounts
  addAccount,
  getAccounts,
  deleteAccount,

  addAlert,
  getAlerts,
  deleteAlert,

  addBudget,
  getBudgets,
  deleteBudget,


  addSyncEvent,
  getUnsyncedEvents,
  markEventsSynced,
  deleteAllEvents,
  deleteEvent,
  getAllEvents,
  setSetting,
  getSetting,
  getAllSettings
};
