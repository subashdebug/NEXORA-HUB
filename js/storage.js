// Saves and loads data on this device. Every app uses this, under its own key.
const Store = {
  prefix: 'myhub:',

  get(key, fallback) {
    try {
      const raw = localStorage.getItem(this.prefix + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  },

  set(key, value) {
    localStorage.setItem(this.prefix + key, JSON.stringify(value));
    if (typeof Sync !== 'undefined') Sync.touch(key);
  },

  remove(key) {
    localStorage.removeItem(this.prefix + key);
    if (typeof Sync !== 'undefined') Sync.touch(key);
  },

  allKeys() {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(this.prefix)) keys.push(k.slice(this.prefix.length));
    }
    return keys;
  }
};
