// Focus timer: 25 minutes of focus, 5 minutes of break, with a progress ring. Completed focus sessions are logged.
(function () {
  const RADIUS = 96;
  const CIRC = 2 * Math.PI * RADIUS;
  const FOCUS = 25 * 60;
  const BREAK = 5 * 60;

  function mount(el) {
    let mode = 'focus';
    let secondsLeft = FOCUS;
    let endAt = null;
    let interval = null;

    const display = UI.el('div', { class: 'timer-display' });
    const ring = UI.el('div', { class: 'ring' });
    ring.innerHTML = '<svg viewBox="0 0 220 220" aria-hidden="true">'
      + '<circle class="track" cx="110" cy="110" r="' + RADIUS + '"/>'
      + '<circle class="progress" cx="110" cy="110" r="' + RADIUS + '" stroke-dasharray="' + CIRC.toFixed(2) + '" stroke-dashoffset="0"/>'
      + '</svg>';
    const progress = ring.querySelector('.progress');
    ring.appendChild(display);

    const note = UI.el('p', { class: 'center muted small' });
    const startBtn = UI.el('button', { class: 'btn primary', onclick: toggle }, 'Start');
    const segFocus = UI.el('button', { onclick: () => setMode('focus') }, 'Focus 25 min');
    const segBreak = UI.el('button', { onclick: () => setMode('break') }, 'Break 5 min');
    const todayEl = UI.el('p', { class: 'summary' });
    const weekEl = UI.el('div');

    function total() { return mode === 'focus' ? FOCUS : BREAK; }

    function fmt(s) {
      return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    }

    function render() {
      display.textContent = fmt(secondsLeft);
      progress.style.strokeDashoffset = (CIRC * (1 - secondsLeft / total())).toFixed(2);
      progress.style.stroke = mode === 'focus' ? 'var(--accent)' : 'var(--ok)';
      startBtn.textContent = interval ? 'Pause' : (secondsLeft < total() ? 'Resume' : 'Start');
      segFocus.classList.toggle('on', mode === 'focus');
      segBreak.classList.toggle('on', mode === 'break');
    }

    function stopTimer() {
      clearInterval(interval);
      interval = null;
    }

    function toggle() {
      if (interval) {
        stopTimer();
        secondsLeft = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      } else {
        endAt = Date.now() + secondsLeft * 1000;
        interval = setInterval(tick, 250);
      }
      render();
    }

    function reset() {
      stopTimer();
      secondsLeft = total();
      note.textContent = '';
      render();
    }

    function setMode(m) {
      stopTimer();
      mode = m;
      secondsLeft = total();
      note.textContent = '';
      render();
    }

    function tick() {
      secondsLeft = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      if (secondsLeft === 0) finish();
      render();
    }

    function finish() {
      stopTimer();
      if (mode === 'focus') {
        logFocus(25);
        note.textContent = 'Focus session complete. Take a short break.';
      } else {
        note.textContent = 'Break over. Ready for another focus session?';
      }
      secondsLeft = total();
    }

    function logFocus(minutes) {
      const log = Store.get('focusLog', {});
      const key = UI.dateKey(new Date());
      log[key] = (log[key] || 0) + minutes;
      Store.set('focusLog', log);
      drawHistory();
    }

    function drawHistory() {
      const log = Store.get('focusLog', {});
      const today = UI.dateKey(new Date());
      todayEl.textContent = 'Today: ' + (log[today] || 0) + ' min focused';
      weekEl.innerHTML = '';
      for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = UI.dateKey(d);
        weekEl.appendChild(UI.el('div', { class: 'item' }, [
          UI.el('span', { class: 'grow', text: i === 0 ? 'Today' : key }),
          UI.el('strong', { text: (log[key] || 0) + ' min' })
        ]));
      }
    }

    el.innerHTML = '';
    el.append(
      UI.el('div', { class: 'panel ring-wrap' }, [
        UI.el('div', { class: 'btn-row', style: 'margin-bottom:18px' }, [
          UI.el('div', { class: 'seg' }, [segFocus, segBreak])
        ]),
        ring,
        note,
        UI.el('div', { class: 'btn-row' }, [startBtn, UI.el('button', { class: 'btn', onclick: reset }, 'Reset')])
      ]),
      UI.el('div', { class: 'panel' }, [UI.el('h2', { text: 'Focus history' }), todayEl, weekEl])
    );

    render();
    drawHistory();
    return () => stopTimer();
  }

  registerApp({ id: 'focus-timer', name: 'Focus Timer', group: 'Study', icon: 'ti-clock', mount });
})();
