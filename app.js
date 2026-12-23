'use strict';
(() => {
  const $ = (selector) => document.querySelector(selector);
  const STORE = 'switchboard.automations.v1';
  const HISTORY = 'switchboard.history.v1';
  let automations = readStore(STORE, []);
  let history = readStore(HISTORY, []);
  let recognition = null;

  function readStore(key, fallback) {
    try { const value = JSON.parse(localStorage.getItem(key)); return Array.isArray(value) ? value : fallback; }
    catch { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { showReply('Could not save data in this browser.', true); }
  }
  function log(message) {
    history.unshift({ message, at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
    history = history.slice(0, 15); save(HISTORY, history); renderHistory();
  }
  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  }
  function showReply(text, error = false) {
    const node = $('#command-reply'); node.textContent = text; node.classList.toggle('error', error);
  }
  function reminder(text, minutes) {
    window.setTimeout(() => {
      speak(`Reminder: ${text}`); log(`Reminder: ${text}`);
      if ('Notification' in window && Notification.permission === 'granted') new Notification('Switchboard reminder', { body: text });
    }, minutes * 60000);
    log(`Reminder set for ${minutes} minute${minutes === 1 ? '' : 's'}: ${text}`);
  }
  function runCommand(raw) {
    const text = raw.trim(); if (!text) return;
    $('#command-input').value = text;
    const lower = text.toLocaleLowerCase();
    const time = lower.match(/^(?:what(?:'s| is) the time|tell me the time|what time is it)\??$/);
    const setReminder = lower.match(/^remind me in (\d{1,4}) minutes? to (.+)$/i);
    const say = lower.match(/^(?:say|speak|read aloud)\s+(.+)$/i);
    let reply;
    if (time) reply = `It is ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.`;
    else if (setReminder) {
      const minutes = Number(setReminder[1]);
      if (minutes < 1 || minutes > 1440) { showReply('Choose a reminder between 1 and 1,440 minutes.', true); return; }
      reminder(setReminder[2].trim(), minutes);
      reply = `Okay, I’ll remind you in ${minutes} minute${minutes === 1 ? '' : 's'} to ${setReminder[2].trim()}. Keep this page open.`;
    } else if (say) reply = say[1];
    else if (/flashlight|torch|wifi|wi-fi|bluetooth|open app|send (?:a )?text|phone settings/.test(lower)) {
      showReply('This command needs a paired Android companion, which is not installed. No phone action was taken.', true); log(`Unsupported device command: ${text}`); return;
    } else {
      showReply('Try “what time is it?”, “say hello”, or “remind me in 5 minutes to stretch.” Phone controls need an Android companion.', true); return;
    }
    showReply(reply); speak(reply); log(`Command: ${text}`);
  }
  function renderAutomations() {
    const list = $('#automation-list'); list.replaceChildren();
    if (!automations.length) { const empty = document.createElement('div'); empty.className = 'empty'; empty.textContent = 'No automations yet. Create one above.'; list.append(empty); return; }
    automations.forEach((item) => {
      const row = document.createElement('div'); row.className = 'automation';
      const toggle = document.createElement('input'); toggle.type = 'checkbox'; toggle.className = 'toggle'; toggle.checked = item.enabled; toggle.setAttribute('aria-label', `Enable ${item.message}`);
      toggle.addEventListener('change', () => { item.enabled = toggle.checked; item.lastRun = null; save(STORE, automations); renderAutomations(); });
      const info = document.createElement('div'); info.className = 'auto-info';
      const title = document.createElement('strong'); title.textContent = item.message;
      const detail = document.createElement('span'); detail.textContent = item.type === 'daily' ? `Daily at ${item.time} · ${item.enabled ? 'On' : 'Off'}` : `Every ${item.minutes} minutes · ${item.enabled ? 'On' : 'Off'}`;
      info.append(title, detail);
      const remove = document.createElement('button'); remove.className = 'icon-btn'; remove.type = 'button'; remove.textContent = '✕'; remove.setAttribute('aria-label', `Delete ${item.message}`);
      remove.addEventListener('click', () => { automations = automations.filter((other) => other.id !== item.id); save(STORE, automations); renderAutomations(); });
      row.append(toggle, info, remove); list.append(row);
    });
  }
  function renderHistory() {
    const list = $('#history-list'); list.replaceChildren();
    if (!history.length) { const empty = document.createElement('div'); empty.className = 'empty'; empty.textContent = 'Your activity will appear here.'; list.append(empty); return; }
    history.forEach((event) => {
      const row = document.createElement('div'); row.className = 'history-item';
      const icon = document.createElement('span'); icon.className = 'history-icon'; icon.textContent = '↗';
      const content = document.createElement('span'); content.textContent = `${event.at} — ${event.message}`;
      row.append(icon, content); list.append(row);
    });
  }
  function tick() {
    const now = new Date();
    automations.forEach((item) => {
      if (!item.enabled) return;
      if (item.type === 'daily') {
        const minute = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()} ${now.getHours()}:${now.getMinutes()}`;
        if (`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` === item.time && item.lastRun !== minute) {
          item.lastRun = minute; speak(item.message); log(`Automation: ${item.message}`);
        }
      } else if (!item.nextRun || now.getTime() >= item.nextRun) {
        item.nextRun = now.getTime() + item.minutes * 60000; speak(item.message); log(`Automation: ${item.message}`);
      }
    });
    save(STORE, automations);
  }
  $('#command-form').addEventListener('submit', (event) => { event.preventDefault(); runCommand($('#command-input').value); });
  $('#automation-form').addEventListener('submit', (event) => {
    event.preventDefault(); const type = $('#auto-type').value;
    const item = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, message: $('#auto-message').value.trim(), type, enabled: true, lastRun: null };
    if (!item.message) return;
    if (type === 'daily') item.time = $('#auto-time').value;
    else { item.minutes = Math.max(5, Math.min(720, Number($('#auto-interval').value) || 30)); item.nextRun = Date.now() + item.minutes * 60000; }
    automations.unshift(item); save(STORE, automations); renderAutomations(); $('#auto-message').value = ''; log(`Automation saved: ${item.message}`);
  });
  $('#auto-type').addEventListener('change', (event) => {
    const daily = event.target.value === 'daily'; $('#daily-wrap').hidden = !daily; $('#interval-wrap').hidden = daily;
  });
  $('#clear-history').addEventListener('click', () => { history = []; save(HISTORY, history); renderHistory(); });
  $('#voice-button').addEventListener('click', () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { showReply('Voice input is not supported in this browser. Try a recent version of Chrome, or type your command.', true); return; }
    if (recognition) { recognition.stop(); return; }
    recognition = new SpeechRecognition(); recognition.lang = navigator.language || 'en-US'; recognition.interimResults = false; recognition.maxAlternatives = 1;
    $('#voice-button').textContent = 'Listening… tap to stop';
    recognition.onresult = (event) => runCommand(event.results[0][0].transcript);
    recognition.onerror = (event) => showReply(`Voice input could not start: ${event.error}. Check microphone permission.`, true);
    recognition.onend = () => { recognition = null; $('#voice-button').textContent = '🎙️  Speak a command'; };
    try { recognition.start(); } catch { recognition = null; $('#voice-button').textContent = '🎙️  Speak a command'; showReply('Voice input could not start. Try again or type your command.', true); }
  });
  renderAutomations(); renderHistory(); window.setInterval(tick, 10000);
})();

