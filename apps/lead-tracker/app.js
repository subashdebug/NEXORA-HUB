// Lead Tracker: record web development leads and move them through stages.
(function () {
  const STATUSES = ['New', 'Contacted', 'Replied', 'Won', 'Lost'];

  function mount(el) {
    let filter = 'All';

    el.innerHTML = `
      <div class="panel">
        <h2>Add lead</h2>
        <form class="form" id="leadForm">
          <input name="name" placeholder="Business or person name" required>
          <input name="contact" placeholder="Phone, WhatsApp or email">
          <input name="source" placeholder="Where you found them (Instagram, Google, referral)">
          <textarea name="note" rows="2" placeholder="Notes"></textarea>
          <button type="submit" class="btn primary">Add lead</button>
        </form>
      </div>
      <div class="panel">
        <div class="row between">
          <h2>Leads</h2>
          <select id="filter"></select>
        </div>
        <p class="summary" id="summary"></p>
        <div id="list"></div>
      </div>`;

    const form = el.querySelector('#leadForm');
    const list = el.querySelector('#list');
    const summary = el.querySelector('#summary');
    const filterSel = el.querySelector('#filter');

    ['All', ...STATUSES].forEach((s) => {
      const o = document.createElement('option');
      o.value = s;
      o.textContent = s;
      filterSel.appendChild(o);
    });
    filterSel.addEventListener('change', () => { filter = filterSel.value; render(); });

    function load() { return Store.get('leads', []); }
    function save(leads) { Store.set('leads', leads); }

    function updateLead(id, changes) {
      save(load().map((l) => (l.id === id ? { ...l, ...changes } : l)));
      render();
    }

    function removeLead(id) {
      save(load().filter((l) => l.id !== id));
      render();
    }

    function leadCard(lead) {
      const card = document.createElement('div');
      card.className = 'lead';

      const top = document.createElement('div');
      top.className = 'row between';

      const name = document.createElement('strong');
      name.textContent = lead.name;

      const statusSel = document.createElement('select');
      STATUSES.forEach((s) => {
        const o = document.createElement('option');
        o.value = s;
        o.textContent = s;
        if (s === lead.status) o.selected = true;
        statusSel.appendChild(o);
      });
      statusSel.addEventListener('change', () => updateLead(lead.id, { status: statusSel.value }));

      top.append(name, statusSel);
      card.appendChild(top);

      const meta = [lead.contact, lead.source].filter(Boolean).join(' · ');
      if (meta) {
        const p = document.createElement('p');
        p.className = 'muted small';
        p.textContent = meta;
        card.appendChild(p);
      }
      if (lead.note) {
        const n = document.createElement('p');
        n.className = 'small';
        n.textContent = lead.note;
        card.appendChild(n);
      }

      const del = document.createElement('button');
      del.className = 'btn danger small';
      del.textContent = 'Delete';
      del.addEventListener('click', () => {
        if (confirm('Delete this lead?')) removeLead(lead.id);
      });
      card.appendChild(del);

      return card;
    }

    function render() {
      const leads = load();

      const counts = STATUSES.map((s) => s + ': ' + leads.filter((l) => l.status === s).length);
      summary.textContent = 'Total: ' + leads.length + ' · ' + counts.join(' · ');

      list.innerHTML = '';
      const shown = leads.filter((l) => filter === 'All' || l.status === filter);
      if (!shown.length) {
        const p = document.createElement('p');
        p.className = 'muted';
        p.textContent = leads.length ? 'No leads with this status.' : 'No leads yet. Add your first one above.';
        list.appendChild(p);
        return;
      }
      shown.forEach((lead) => list.appendChild(leadCard(lead)));
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const name = String(fd.get('name') || '').trim();
      if (!name) return;

      const leads = load();
      leads.unshift({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        name,
        contact: String(fd.get('contact') || '').trim(),
        source: String(fd.get('source') || '').trim(),
        note: String(fd.get('note') || '').trim(),
        status: 'New',
        created: new Date().toISOString()
      });
      save(leads);
      form.reset();
      render();
    });

    render();
  }

  registerApp({ id: 'lead-tracker', name: 'Lead Tracker', group: 'Work', icon: 'ti-users', mount });
})();
