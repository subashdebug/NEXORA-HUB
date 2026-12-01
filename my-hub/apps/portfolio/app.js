// Portfolio: your projects, ready to show clients.
(function () {
  function mount(el) {
    const title = UI.el('input', { placeholder: 'Project name' });
    const kind = UI.el('input', { placeholder: 'Type (e.g. Online store, One-page site)' });
    const link = UI.el('input', { placeholder: 'Live link (optional)' });
    const desc = UI.el('textarea', { rows: 2, placeholder: 'What you built and for whom' });
    const list = UI.el('div');

    function add() {
      const t = title.value.trim();
      if (!t) return;
      const items = Store.get('portfolio', []);
      items.unshift({ id: UI.uid(), title: t, kind: kind.value.trim(), link: link.value.trim(), desc: desc.value.trim() });
      Store.set('portfolio', items);
      [title, kind, link, desc].forEach((i) => { i.value = ''; });
      render();
    }

    function remove(id) {
      Store.set('portfolio', Store.get('portfolio', []).filter((p) => p.id !== id));
      render();
    }

    function render() {
      const items = Store.get('portfolio', []);
      list.innerHTML = '';
      if (!items.length) {
        list.appendChild(UI.empty('No projects yet. Add your first one above.'));
        return;
      }
      items.forEach((p) => {
        list.appendChild(UI.el('div', { class: 'lead' }, [
          UI.el('div', { class: 'row between' }, [
            UI.el('strong', { text: p.title }),
            p.kind ? UI.el('span', { class: 'muted small', text: p.kind }) : null
          ]),
          p.desc ? UI.el('p', { class: 'small', text: p.desc }) : null,
          p.link ? UI.el('a', { class: 'small', href: p.link, target: '_blank', rel: 'noopener', text: p.link }) : null,
          UI.el('div', {}, [UI.el('button', { class: 'btn danger small', onclick: () => {
            if (confirm('Remove this project?')) remove(p.id);
          } }, 'Remove')])
        ]));
      });
    }

    el.innerHTML = '';
    el.append(
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'Add project' }),
        UI.el('div', { class: 'form' }, [title, kind, link, desc, UI.el('button', { class: 'btn primary', onclick: add }, 'Add project')])
      ]),
      UI.el('div', { class: 'panel' }, [UI.el('h2', { text: 'My projects' }), list])
    );
    render();
  }

  registerApp({ id: 'portfolio', name: 'Portfolio', group: 'Work', icon: 'ti-briefcase', mount });
})();
