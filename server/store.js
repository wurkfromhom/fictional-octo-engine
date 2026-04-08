// In-memory store for auth state and email results
const store = {
  authenticated: false,
  tokens: null,
  running: false,
  lastRun: null,
  results: {
    important: [],
    notImportant: [],
    trash: [],
  },
};

export function getStore() {
  return store;
}

export function updateStore(updates) {
  Object.assign(store, updates);
}
