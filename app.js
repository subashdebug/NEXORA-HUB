// Money & Expenses: log spending and income, set a monthly limit, see where money goes, and track no-spend days.
(function () {
  const CATS = ['Food', 'Transport', 'Bills', 'Study', 'Personal', 'Family', 'Other'];

  function mount(el) {
    let month = UI.dateKey(new Date()).slice(0, 7);
    const msg = UI.el('p', { class: 'notice' });

    const type = UI.el('select', {}, [
      UI.el('option', { value: 'expense', text: 'Spent' }),
      UI.el('option', { value: 'income', text: 'Received' })
    ]);
    const cat = UI.el('select', {}, CATS.map((c) => UI.el('option', { value: c, text: c })));
    const date = UI.el('input', { type: 'date', value: UI.dateKey(new Date()) });
    const amount = UI.el('input', { type: 'number', min: '0', placeholder: 'Amount in PKR' });
    const note = UI.el('input', { placeholder: 'What for (optional)' });
    const limit = UI.el('input', { type: 'number', min: '0', placeholder: 'Monthly spending limit in PKR' });
    const monthPick = UI.el('input', { type: 'month', value: month });
    const summary = UI.el('div', { class: 'tiles' });
    const breakdown = UI.el('div');
    const calendar = UI.el('div', { class: 'cal' });
    const calLine = UI.el('p', { class: 'summary' });
    const list = UI.el('div');

    const entries = () => Store.get('expenses', []);
    const monthItems = () => entries().filter((e) => String(e.date).startsWith(month));

    function add() {
      const a = Number(amount.value);
      if (!a || a <= 0 || !date.value) { msg.textContent = 'Enter an amount and a date.'; return; }
      const items = entries();
      items.push({
        id: UI.uid(),
        date: date.value,
        type: type.value,
        category: type.value === 'income' ? 'Income' : cat.value,
        amount: a,
        note: note.value.trim()
      });
      items.sort((x, y) => (x.date < y.date ? 1 : -1));
      Store.set('expenses', items);
      amount.value = '';
      note.value = '';
      msg.textContent = 'Saved.';
      render();
    }

    function remove(id) {
      if (!confirm('Delete this entry?')) return;
      Store.set('expenses', entries().filter((e) => e.id !== id));
      render();
    }

    function saveLimit() {
      Store.set('moneyLimit', Number(limit.value) || 0);
      msg.textContent = 'Limit saved.';
      render();
    }

    function render() {
      const items = monthItems();
      const spent = UI.sumBy(items, 'expense');
      const received = UI.sumBy(items, 'income');
      const budget = Number(Store.get('moneyLimit', 0)) || 0;
      const left = budget - spent;

      summary.innerHTML = '';
      summary.append(
        UI.tile('Received', UI.money(received), 'This month'),
        UI.tile('Spent', UI.money(spent), 'This month'),
        UI.tile(budget ? 'Left to spend' : 'Net', UI.money(budget ? left : received - spent),
          budget ? (left < 0 ? 'Over your limit' : 'Limit ' + UI.money(budget)) : 'Received minus spent')
      );

      breakdown.innerHTML = '';
      const byCat = CATS
        .map((c) => [c, items.filter((e) => e.type === 'expense' && e.category === c).reduce((t, e) => t + e.amount, 0)])
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1]);
      if (!byCat.length) breakdown.appendChild(UI.empty('No spending logged this month.'));
      byCat.forEach(([c, v]) => {
        const pct = spent ? Math.round((v / spent) * 100) : 0;
        breakdown.appendChild(UI.el('div', { class: 'item' }, [
          UI.el('span', { class: 'grow', text: c }),
          UI.el('span', { class: 'muted small', text: pct + '%' }),
          UI.el('strong', { text: UI.money(v) })
        ]));
      });

      calendar.innerHTML = '';
      const [y, m] = month.split('-').map(Number);
      const days = new Date(y, m, 0).getDate();
      const spentDays = new Set(items.filter((e) => e.type === 'expense').map((e) => Number(String(e.date).slice(8, 10))));
      const now = new Date();
      const todayKey = UI.dateKey(now);
      let free = 0;
      for (let d = 1; d <= days; d++) {
        const key = month + '-' + String(d).padStart(2, '0');
        let cls = 'day';
        if (key > todayKey) cls += ' future';
        else if (spentDays.has(d)) cls += ' spent';
        else { cls += ' free'; free++; }
        calendar.appendChild(UI.el('div', { class: cls, title: key, text: String(d) }));
      }
      calLine.textContent = 'No-spend days so far this month: ' + free + ' (green). Red days had spending.';

      list.innerHTML = '';
      if (!items.length) list.appendChild(UI.empty('Nothing logged for this month yet.'));
      items.forEach((e) => {
        list.appendChild(UI.el('div', { class: 'item' }, [
          UI.el('span', { class: 'muted small time', text: String(e.date).slice(5) }),
          UI.el('span', { class: 'grow', text: e.note ? e.note + ' · ' + e.category : e.category }),
          UI.el('strong', { class: e.type === 'income' ? 'pos' : 'neg', text: (e.type === 'income' ? '+ ' : '− ') + UI.money(e.amount) }),
          UI.el('button', { class: 'btn danger small', onclick: () => remove(e.id) }, 'Delete')
        ]));
      });
    }

    monthPick.addEventListener('change', () => { month = monthPick.value || month; render(); });

    el.innerHTML = '';
    el.append(
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'Log an entry' }),
        UI.el('div', { class: 'form' }, [
          UI.el('div', { class: 'form two' }, [type, date]),
          UI.el('div', { class: 'form two' }, [cat, amount]),
          note,
          UI.el('button', { class: 'btn primary', onclick: add }, 'Save entry'),
          msg
        ])
      ]),
      summary,
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'Monthly spending limit' }),
        UI.el('div', { class: 'row' }, [limit, UI.el('button', { class: 'btn', onclick: saveLimit }, 'Save limit')])
      ]),
      UI.el('div', { class: 'panel' }, [UI.el('h2', { text: 'Where it went' }), breakdown]),
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'No-spend days' }),
        calLine,
        calendar
      ]),
      UI.el('div', { class: 'panel' }, [
        UI.el('div', { class: 'row between' }, [UI.el('h2', { text: 'Entries' }), monthPick]),
        list
      ])
    );
    limit.value = Number(Store.get('moneyLimit', 0)) || '';
    render();
  }

  registerApp({ id: 'money', name: 'Money & Expenses', group: 'Personal', icon: 'ti-coin', mount });
})();
