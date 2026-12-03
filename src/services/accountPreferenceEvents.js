const listeners = new Set();
export function publishAccountPreferences(preferences) {
  for (const listener of listeners) listener(preferences);
}
export function subscribeAccountPreferences(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
