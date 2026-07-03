// db.js

const DB_NAME = "budget_app";
const DB_VERSION = 1;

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
    };

    request.onsuccess = (event) => {
      dbInstance = event.target.result;
      resolve(true);
    };

    request.onerror = () => {
      reject("Failed to open database");
    };
  });
}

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

    request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to add transaction");
  });
}

function editTransaction(tx) {
  return new Promise((resolve, reject) => {
    const store = dbInstance
      .transaction("transactions", "readwrite")
      .objectStore("transactions");

    const request = store.put(tx);

    request.onsuccess = () => resolve(true);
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

      const filtered = all.filter(tx => {
        const d = new Date(tx.date);

        return (
          d.getFullYear() === year &&
          d.getMonth() === month
        );
      });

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

    request.onsuccess = () => resolve(true);
    request.onerror = () => reject("Failed to delete transaction");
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

    request.onsuccess = () => resolve(true);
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

    request.onsuccess = () => resolve(true);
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

  // accounts
  addAccount,
  getAccounts
};
