// Sales & expense log: income from client work and product sales, and your expenses.
(function () {
  function mount(el) {
    const type = UI.el('select', {}, [
      UI.el('option', { value: 'income', text: 'Income' }),
      UI.el('option', { value: 'expense', text: 'Expense' })
    ]);
    const date = UI.el('input', { type: 'date', value: UI.dateKey(new Date()) });
    const desc = UI.el('input', { placeholder: 'What for (e.g. Client site, Digital product sale)' });
    const amount = UI.el('input', { type: 'number', min: '0', placeholder: 'Amount in PKR' });
    const tiles = UI.el('div', { class: 'tiles' });
    const list = UI.el('div');

    function add() {
      const a = Number(amount.value);
      if (!desc.value.trim() || !a || !date.value) return;
      const items = Store.get('sales', []);
      items.push({ id: UI.uid(), date: date.value, type: type.value, desc: desc.value.trim(), amount: a });
      items.sort((x, y) => (x.date < y.date ? 1 : -1));
      Store.set('sales', items);
      desc.value = '';
      amount.value = '';
      render();
    }

    function remove(id) {
      if (!confirm('Delete this entry?')) return;
      Store.set('sales', Store.get('sales', []).filter((s) => s.id !== id));
      render();
    }

    function render() {
      const items = Store.get('sales', []);
      const monthKey = UI.dateKey(new Date()).slice(0, 7);
      const month = items.filter((s) => String(s.date).startsWith(monthKey));
      const income = UI.sumBy(month, 'income');
      const expense = UI.sumBy(month, 'expense');

      tiles.innerHTML = '';
      tiles.append(
        UI.tile('Income this month', UI.money(income)),
        UI.tile('Expenses this month', UI.money(expense)),
        UI.tile('Net this month', UI.money(income - expense))
      );

      list.innerHTML = '';
      if (!items.length) {
        list.appendChild(UI.empty('No entries yet. Add your first income or expense above.'));
        return;
      }
      items.forEach((s) => {
        list.appendChild(UI.el('div', { class: 'item' }, [
          UI.el('span', { class: 'muted small time', text: s.date }),
          UI.el('span', { class: 'grow', text: s.desc }),
          UI.el('strong', { class: s.type === 'income' ? 'pos' : 'neg', text: (s.type === 'income' ? '+ ' : '− ') + UI.money(s.amount) }),
          UI.el('button', { class: 'btn danger small', onclick: () => remove(s.id) }, 'Delete')
        ]));
      });
    }

    el.innerHTML = '';
    el.append(
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'Add entry' }),
        UI.el('div', { class: 'form' }, [
          UI.el('div', { class: 'form two' }, [type, date]),
          desc,
          amount,
          UI.el('button', { class: 'btn primary', onclick: add }, 'Save entry')
        ])
      ]),
      tiles,
      UI.el('div', { class: 'panel' }, [UI.el('h2', { text: 'Recent entries' }), list])
    );
    render();
  }

  registerApp({ id: 'sales-log', name: 'Sales & Expenses', group: 'Work', icon: 'ti-wallet', mount });
})();
