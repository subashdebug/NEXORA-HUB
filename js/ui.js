// Small helpers shared by every app.
const UI = {
  // Build an element safely: UI.el('button', { class: 'btn', onclick: fn }, 'Save')
  el(tag, props, children) {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'value') node.value = v;
      else if (k === 'checked') node.checked = !!v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    });
    [].concat(children == null ? [] : children).forEach((c) => {
      if (c == null || c === false) return;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    });
    return node;
  },

  uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  },

  // Local date as YYYY-MM-DD
  dateKey(d) {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  },

  // "09:30" -> 570
  toMins(hhmm) {
    const [h, m] = String(hhmm).split(':').map(Number);
    return h * 60 + m;
  },

  money(n) {
    return 'PKR ' + Math.round(Number(n) || 0).toLocaleString('en-PK');
  },

  sumBy(items, type) {
    return items.filter((i) => i.type === type).reduce((t, i) => t + (Number(i.amount) || 0), 0);
  },

  empty(text) {
    return UI.el('p', { class: 'muted', text });
  },

  tile(label, value, sub) {
    return UI.el('div', { class: 'tile' }, [
      UI.el('div', { class: 'label', text: label }),
      UI.el('div', { class: 'value', text: value }),
      sub ? UI.el('div', { class: 'sub', text: sub }) : null
    ]);
  },

  applyTheme(theme) {
    document.documentElement.dataset.theme = theme === 'light' ? 'light' : 'dark';
  }
};
