// Idea inbox: quick notes so no business or product idea gets lost.
(function () {
  function mount(el) {
    const text = UI.el('input', { placeholder: 'Quick idea (product, client, app, anything)' });
    const list = UI.el('div');

    function add() {
      const t = text.value.trim();
      if (!t) return;
      const items = Store.get('ideas', []);
      items.unshift({ id: UI.uid(), text: t, done: false, created: UI.dateKey(new Date()) });
      Store.set('ideas', items);
      text.value = '';
      render();
    }

    function update(id, changes) {
      Store.set('ideas', Store.get('ideas', []).map((i) => (i.id === id ? { ...i, ...changes } : i)));
      render();
    }

    function remove(id) {
      Store.set('ideas', Store.get('ideas', []).filter((i) => i.id !== id));
      render();
    }

    function render() {
      const items = Store.get('ideas', []);
      list.innerHTML = '';
      if (!items.length) {
        list.appendChild(UI.empty('No ideas yet. Write your first one above.'));
        return;
      }
      const sorted = [...items].sort((a, b) => Number(a.done) - Number(b.done));
      sorted.forEach((i) => {
        list.appendChild(UI.el('div', { class: 'item' + (i.done ? ' done' : '') }, [
          UI.el('input', { type: 'checkbox', class: 'checkbox', checked: i.done, onchange: (e) => update(i.id, { done: e.target.checked }) }),
          UI.el('span', { class: 'grow text', text: i.text }),
          UI.el('span', { class: 'muted small', text: i.created }),
          UI.el('button', { class: 'btn danger small', onclick: () => remove(i.id) }, 'Delete')
        ]));
      });
    }

    el.innerHTML = '';
    el.append(
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'New idea' }),
        UI.el('div', { class: 'row' }, [text, UI.el('button', { class: 'btn primary', onclick: add }, 'Save')])
      ]),
      UI.el('div', { class: 'panel' }, [UI.el('h2', { text: 'Ideas' }), list])
    );
    render();
  }

  registerApp({ id: 'idea-inbox', name: 'Idea Inbox', group: 'Work', icon: 'ti-bulb', mount });
})();
