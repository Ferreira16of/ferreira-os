'use strict';
/* Ferreira OS — casca desktop + Linux x86 real (CheerpX/WebVM) na aba.
   O disco do Debian é um overlay gravável em IndexedDB: programa instalado
   e arquivo criado sobrevivem a recarregar a página, neste navegador. */

const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => [...(el || document).querySelectorAll(s)];

/* ================= BOOT ================= */
const bootLines = [
  ['FERREIRA OS BIOS 1.0 — DESKTOP-776MEG3', 260],
  ['CPU: a tua, emprestada pra aba .......... <b>OK</b>', 300],
  ['RAM: a que o navegador deixar ........... <b>OK</b>', 300],
  ['Disco: IndexedDB deste navegador ........ <b>OK</b>', 340],
  ['Sistema: Debian x86 real (CheerpX) ...... <b>OK</b>', 340],
  ['Node, npm, npx: de fábrica .............. <b>OK</b>', 300],
  ['Servidor: nenhum. Conta: nenhuma. ....... <b>OK</b>', 380],
];
let bootDone = false;
function runBoot() {
  const log = $('#boot-log'), fill = $('#boot-fill');
  log.innerHTML = ''; let i = 0;
  const step = () => {
    if (bootDone) return;
    if (i < bootLines.length) {
      log.innerHTML += bootLines[i][0] + '\n';
      fill.style.width = Math.round(((i + 1) / bootLines.length) * 100) + '%';
      setTimeout(step, bootLines[i][1]); i++;
    } else setTimeout(enterDesktop, 420);
  };
  step();
}
function enterDesktop() {
  if (bootDone) return; bootDone = true;
  $('#boot').hidden = true;
  $('#desktop').hidden = false;
  openApp('terminal');
}
$('#boot-skip').addEventListener('click', enterDesktop);

/* ================= RELÓGIO ================= */
function tickClock() {
  const d = new Date();
  $('#clock').textContent = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  $('#clock').title = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
}
setInterval(tickClock, 10000); tickClock();

/* ================= JANELAS ================= */
const wins = new Map(); let zTop = 10, cascade = 0;
const APPS = {
  terminal: { title: 'Terminal — Debian (Linux real)', w: 860, h: 560, build: buildTerminal },
  files:    { title: 'Arquivos', w: 560, h: 480, build: buildFiles },
  notes:    { title: 'Bloco de notas', w: 540, h: 480, build: buildNotes },
  calc:     { title: 'Calculadora', w: 340, h: 520, build: buildCalc },
  guide:    { title: 'Guia de comandos', w: 600, h: 560, build: buildGuide },
  about:    { title: 'Sobre este PC', w: 600, h: 580, build: buildAbout },
};

function openApp(id) {
  if (wins.has(id)) { focusWin(id); return wins.get(id); }
  const app = APPS[id];
  const node = $('#tpl-window').content.firstElementChild.cloneNode(true);
  node.dataset.app = id;
  $('.win-title', node).textContent = app.title;
  const area = $('#windows').getBoundingClientRect();
  const w = Math.min(app.w, area.width - 16), h = Math.min(app.h, area.height - 16);
  node.style.width = w + 'px'; node.style.height = h + 'px';
  const off = (cascade++ % 5) * 34;
  node.style.left = Math.max(8, Math.min(area.width - w - 8, 150 + off)) + 'px';
  node.style.top = Math.max(8, Math.min(area.height - h - 8, 36 + off)) + 'px';
  if (innerWidth <= 640) { node.style.left = '6px'; node.style.top = '118px';
    node.style.width = (area.width - 12) + 'px'; node.style.height = (area.height - 126) + 'px'; }
  $('#windows').appendChild(node);
  const rec = { id, node, body: $('.win-body', node) };
  wins.set(id, rec);
  app.build(rec);
  wireWindow(rec);
  addTask(rec);
  focusWin(id);
  return rec;
}
function focusWin(id) {
  const rec = wins.get(id); if (!rec) return;
  rec.node.hidden = false;
  rec.node.style.zIndex = ++zTop;
  wins.forEach(r => r.node.classList.toggle('focused', r === rec));
  $$('#task-list .task').forEach(t => t.classList.toggle('active', t.dataset.app === id));
  if (id === 'terminal' && term) setTimeout(() => { fitTerm(); term.focus(); }, 30);
}
function closeWin(id) {
  const rec = wins.get(id); if (!rec) return;
  rec.node.remove(); wins.delete(id);
  const t = $(`#task-list .task[data-app="${id}"]`); if (t) t.remove();
}
function addTask(rec) {
  const b = document.createElement('button');
  b.className = 'task'; b.dataset.app = rec.id;
  b.textContent = APPS[rec.id].title.split(' — ')[0];
  b.addEventListener('click', () => {
    if (rec.node.hidden || !rec.node.classList.contains('focused')) focusWin(rec.id);
    else rec.node.hidden = true;
  });
  $('#task-list').appendChild(b);
}
function wireWindow(rec) {
  const node = rec.node, head = $('.win-head', node);
  node.addEventListener('pointerdown', () => focusWin(rec.id), true);
  $('.wb-close', node).addEventListener('click', () => closeWin(rec.id));
  $('.wb-min', node).addEventListener('click', () => { node.hidden = true; });
  $('.wb-max', node).addEventListener('click', () => {
    node.classList.toggle('maxed');
    if (rec.id === 'terminal') setTimeout(fitTerm, 60);
  });
  head.addEventListener('dblclick', e => {
    if (!e.target.closest('.wb')) $('.wb-max', node).click();
  });
  dragify(head, (dx, dy) => {
    if (node.classList.contains('maxed')) return;
    const area = $('#windows').getBoundingClientRect();
    node.style.left = Math.max(-node.offsetWidth + 120,
      Math.min(area.width - 90, node.offsetLeft + dx)) + 'px';
    node.style.top = Math.max(0, Math.min(area.height - 44, node.offsetTop + dy)) + 'px';
  });
  dragify($('.win-resize', node), (dx, dy) => {
    node.style.width = Math.max(280, node.offsetWidth + dx) + 'px';
    node.style.height = Math.max(200, node.offsetHeight + dy) + 'px';
    if (rec.id === 'terminal') fitTerm();
  });
}
function dragify(handle, onMove) {
  handle.addEventListener('pointerdown', e => {
    if (e.target.closest('.wb')) return;
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    let x = e.clientX, y = e.clientY;
    const move = ev => { onMove(ev.clientX - x, ev.clientY - y); x = ev.clientX; y = ev.clientY; };
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
  });
}
$$('[data-open]').forEach(b => b.addEventListener('click', () => {
  openApp(b.dataset.open); $('#start-menu').hidden = true;
}));
$('#start-btn').addEventListener('click', e => {
  e.stopPropagation();
  $('#start-menu').hidden = !$('#start-menu').hidden;
});
document.addEventListener('click', e => {
  if (!e.target.closest('#start-menu')) $('#start-menu').hidden = true;
});
$('#btn-reboot').addEventListener('click', () => location.reload());
$('#btn-power').addEventListener('click', () => {
  $('#desktop').hidden = true; $('#off').hidden = false;
});
$('#btn-on').addEventListener('click', () => location.reload());

/* ================= TERMINAL / LINUX REAL ================= */
let term = null, fitAddon = null, sendKey = null, cxReady = false, cxBooting = false;
const DISK_URL = localStorage.getItem('fos-disk-url') ||
  'wss://disks.webvm.io/debian_large_20230522_5044875331.ext2';
const CX_URL = localStorage.getItem('fos-cx-url') ||
  'https://cxrtnc.leaningtech.com/1.2.8/cx.esm.js';
const IDB_NAME = 'ferreira-os-disco';

function buildTerminal(rec) {
  rec.body.innerHTML = `
    <div class="term-wrap">
      <div class="term-bar">
        <button data-cmd="node -v && npm -v && npx -v">node · npm · npx</button>
        <button data-cmd="python3 --version">python3</button>
        <button data-cmd="uname -a">uname</button>
        <button data-cmd="ls -la">ls</button>
        <button data-cmd="clear">limpar</button>
        <span class="term-state" id="term-state">ligando a máquina…</span>
      </div>
      <div id="term-host"></div>
    </div>`;
  $$('.term-bar button', rec.body).forEach(b =>
    b.addEventListener('click', () => typeInTerm(b.dataset.cmd + '\n')));
  startLinux();
}
function setTermState(s) { const el = $('#term-state'); if (el) el.textContent = s; }
function typeInTerm(str) {
  if (!sendKey) return;
  const bytes = new TextEncoder().encode(str);
  bytes.forEach(b => sendKey(b));
  if (term) term.focus();
}
window.__fosType = typeInTerm; // gancho de teste automatizado

function fitTerm() { try { if (fitAddon) fitAddon.fit(); } catch (e) {} }

async function startLinux() {
  if (cxBooting || cxReady) { if (term) setTimeout(() => { fitTerm(); term.focus(); }, 40); return; }
  cxBooting = true;
  const host = $('#term-host');
  if (!window.crossOriginIsolated) {
    host.innerHTML = `<div class="term-msg"><b>A máquina não ligou:</b> o navegador exige
      isolamento de origem (headers COOP/COEP) pra rodar o Linux na aba, e esta página
      foi aberta sem eles.<br><br>Jeito certo de abrir: rode <b>python3 serve.py</b> na pasta
      do projeto e acesse <b>http://localhost:8321</b> — ou publique no Vercel, que já vai
      com os headers configurados neste projeto.<br>
      <button onclick="location.reload()">tentar de novo</button></div>`;
    setTermState('sem isolamento de origem');
    cxBooting = false; return;
  }
  term = new Terminal({
    cursorBlink: true, convertEol: true, fontSize: innerWidth <= 640 ? 12 : 14,
    fontFamily: '"JetBrains Mono",Consolas,"DejaVu Sans Mono",monospace',
    theme: { background: '#101410', foreground: '#d8e8dc', cursor: '#f2c230',
             selectionBackground: '#006437' },
    scrollback: 5000,
  });
  fitAddon = new FitAddon.FitAddon();
  term.loadAddon(fitAddon);
  term.open(host);
  fitTerm();
  term.writeln('\x1b[33mFERREIRA OS\x1b[0m — ligando o Debian x86 real dentro da aba…');
  term.writeln('Primeira vez baixa pedaços do disco; depois fica em cache neste navegador.');
  term.writeln('');
  try {
    const CheerpX = await import(CX_URL);
    setTermState('baixando o disco…');
    const cloudDevice = DISK_URL.startsWith('wss:')
      ? await CheerpX.CloudDevice.create(DISK_URL)
      : await CheerpX.HttpBytesDevice.create(DISK_URL);
    const idbDevice = await CheerpX.IDBDevice.create(IDB_NAME);
    const overlayDevice = await CheerpX.OverlayDevice.create(cloudDevice, idbDevice);
    const webDevice = await CheerpX.WebDevice.create('vendor');
    const dataDevice = await CheerpX.DataDevice.create();
    const cx = await CheerpX.Linux.create({
      mounts: [
        { type: 'ext2', path: '/', dev: overlayDevice },
        { type: 'dir', path: '/mnt', dev: webDevice },
        { type: 'dir', path: '/data', dev: dataDevice },
        { type: 'devs', path: '/dev' },
      ],
    });
    fitTerm();
    sendKey = cx.setCustomConsole(buf => term.write(new Uint8Array(buf)), term.cols, term.rows);
    term.onData(str => {
      const bytes = new TextEncoder().encode(str);
      bytes.forEach(b => sendKey(b));
    });
    new ResizeObserver(() => fitTerm()).observe(host);
    /* Primeiro boot (e todo boot, idempotente): npm/npx de fábrica.
       A imagem do Debian traz o Node, mas não o npm — o pacote embutido
       neste projeto (vendor/npm*.tgz.b64, montado em /mnt; base64 porque
       o repositório só aceita texto) é decodificado e extraído uma
       vez pra ~/npm-dist e persiste no disco em IndexedDB. */
    setTermState('preparando Node/npm/npx de fábrica…');
    const setup = [
      'chown -R user:user /home/user 2>/dev/null; true',
      'mkdir -p "$HOME/bin"',
      'if [ ! -f "$HOME/.fos-npm-ok" ]; then mkdir -p "$HOME/npm-dist"; ' +
        'MAJOR=$(node -v | sed "s/v\\([0-9]*\\).*/\\1/"); ' +
        'if [ "$MAJOR" -ge 14 ]; then TGZ=/mnt/npm10.tgz.b64; else TGZ=/mnt/npm6.tgz.b64; fi; ' +
        'base64 -d "$TGZ" | tar xz -C "$HOME/npm-dist" --strip-components=1 && ' +
        'touch "$HOME/.fos-npm-ok"; fi',
      'printf \'#!/bin/sh\\nexport npm_config_update_notifier=false CI=true\\nexec node "$HOME/npm-dist/bin/npm-cli.js" "$@"\\n\' > "$HOME/bin/npm"',
      'printf \'#!/bin/sh\\nexport npm_config_update_notifier=false CI=true\\nexec node "$HOME/npm-dist/bin/npx-cli.js" "$@"\\n\' > "$HOME/bin/npx"',
      'chmod +x "$HOME/bin/npm" "$HOME/bin/npx"',
      'grep -q "ferreira-os-bin" "$HOME/.bashrc" 2>/dev/null || ' +
        'echo \'export PATH="$HOME/bin:$PATH" # ferreira-os-bin\' >> "$HOME/.bashrc"',
      'chown -R user:user /home/user 2>/dev/null; true',
    ].join(' && ');
    await cx.run('/bin/bash', ['-c', setup], {
      env: ['HOME=/home/user', 'USER=root', 'PATH=/usr/local/bin:/usr/bin:/bin'],
      cwd: '/home/user', uid: 0, gid: 0,
    });
    setTermState('Debian ligado · disco salvo neste navegador');
    cxReady = true; term.focus();
    await cx.run('/bin/bash', ['--login'], {
      env: ['HOME=/home/user', 'USER=user', 'SHELL=/bin/bash', 'EDITOR=vim',
            'PATH=/home/user/bin:/usr/local/bin:/usr/bin:/bin',
            'LANG=pt_BR.UTF-8', 'LC_ALL=C.UTF-8', 'TERM=xterm-256color'],
      cwd: '/home/user', uid: 1000, gid: 1000,
    });
    setTermState('sessão encerrada — feche e abra o Terminal');
    cxReady = false; cxBooting = false;
  } catch (err) {
    console.error(err);
    setTermState('falhou ao ligar');
    term.writeln('');
    term.writeln('\x1b[31mNão consegui ligar a máquina.\x1b[0m');
    term.writeln('Motivo: ' + (err && err.message ? err.message : err));
    term.writeln('Confira a conexão e recarregue a página. O disco salvo não se perde.');
    cxBooting = false;
  }
}

/* Reset de fábrica: apaga o overlay do disco (programas e arquivos da VM). */
async function resetMachine() {
  if (!confirm('Resetar a máquina pras configurações de fábrica?\n\n' +
    'Isso apaga os programas instalados e os arquivos dentro do Debian, ' +
    'neste navegador. Não tem volta.')) return;
  /* O disco está aberto pelo CheerpX: marca e recarrega; a exclusão roda
     no boot, antes do terminal abrir o banco de novo. */
  localStorage.setItem('ferreira-os-reset-pendente', '1');
  location.reload();
}

/* ================= ARQUIVOS (casca, localStorage) ================= */
const LS_FILES = 'ferreira-os-arquivos';
function loadFiles() {
  try {
    const f = JSON.parse(localStorage.getItem(LS_FILES));
    if (Array.isArray(f)) return f;
  } catch (e) {}
  return [
    { name: 'leia-me.txt', text: 'Bem-vindo ao Ferreira OS.\n\nEste PC roda um Debian x86 de verdade dentro da aba do navegador — sem servidor, sem instalar nada.\n\nAbre o Terminal e testa: node -v\n\nOs arquivos daqui e os programas instalados no Debian ficam salvos neste navegador, mesmo recarregando a página.\n\n— Anthony Ferreira, Mogi das Cruzes', ts: Date.now() },
    { name: 'ideias.txt', text: '1. Mostrar o Ferreira OS pra cliente\n2. Subir no GitHub Pages ou Vercel\n3. Depois: Oracle Always Free pra desktop transmitido', ts: Date.now() },
  ];
}
function saveFiles(f) { localStorage.setItem(LS_FILES, JSON.stringify(f)); }

function buildFiles(rec) {
  rec.body.innerHTML = `<div class="app">
    <h2>Arquivos</h2>
    <p>Guardados neste navegador. Recarregar a página não apaga; limpar os dados do site, sim.</p>
    <div class="row">
      <input type="text" id="new-name" placeholder="nome-do-arquivo.txt" style="flex:1;min-width:160px">
      <button class="btn" id="new-file">+ novo arquivo</button>
    </div>
    <div class="file-list" id="file-list"></div>
  </div>`;
  const render = () => {
    const files = loadFiles();
    const list = $('#file-list', rec.body);
    list.innerHTML = files.length ? '' : '<div class="empty">nenhum arquivo ainda</div>';
    files.forEach((f, i) => {
      const row = document.createElement('div');
      row.className = 'file-row';
      row.innerHTML = `<span class="fname"></span>
        <span class="fmeta">${new Blob([f.text]).size} B · ${new Date(f.ts).toLocaleDateString('pt-BR')}</span>
        <button data-a="open">abrir</button><button data-a="down">baixar</button><button data-a="del">apagar</button>`;
      $('.fname', row).textContent = f.name;
      row.addEventListener('click', e => {
        const a = e.target.dataset.a; if (!a) return;
        if (a === 'open') {
          const n = openApp('notes');
          const ta = $('textarea', n.body), name = $('#note-name', n.body);
          if (ta) { ta.value = f.text; name.value = f.name; ta.dispatchEvent(new Event('input')); }
        }
        if (a === 'down') download(f.name, f.text);
        if (a === 'del' && confirm('Apagar ' + f.name + '?')) {
          files.splice(i, 1); saveFiles(files); render();
        }
      });
      list.appendChild(row);
    });
  };
  $('#new-file', rec.body).addEventListener('click', () => {
    const name = $('#new-name', rec.body).value.trim() || 'sem-nome.txt';
    const files = loadFiles();
    files.unshift({ name, text: '', ts: Date.now() });
    saveFiles(files); $('#new-name', rec.body).value = ''; render();
  });
  render();
}
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ================= BLOCO DE NOTAS ================= */
function buildNotes(rec) {
  rec.body.innerHTML = `<div class="app">
    <div class="row">
      <input type="text" id="note-name" value="anotacao.txt" style="flex:1;min-width:150px">
      <button class="btn" id="note-save">salvar</button>
      <button class="btn ghost" id="note-down">baixar .txt</button>
    </div>
    <textarea id="note-text" placeholder="Escreve aqui. Salva sozinho neste navegador enquanto digita."></textarea>
    <p class="mono" id="note-meta"></p>
  </div>`;
  const ta = $('#note-text', rec.body), name = $('#note-name', rec.body), meta = $('#note-meta', rec.body);
  ta.value = localStorage.getItem('ferreira-os-nota') || '';
  const update = () => {
    localStorage.setItem('ferreira-os-nota', ta.value);
    const words = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
    meta.textContent = ta.value.length + ' caracteres · ' + words + ' palavras · salvo neste navegador';
  };
  ta.addEventListener('input', update); update();
  $('#note-save', rec.body).addEventListener('click', () => {
    const files = loadFiles();
    const i = files.findIndex(f => f.name === name.value.trim());
    const entry = { name: name.value.trim() || 'anotacao.txt', text: ta.value, ts: Date.now() };
    if (i >= 0) files[i] = entry; else files.unshift(entry);
    saveFiles(files);
    meta.textContent = 'salvo em Arquivos como ' + entry.name;
  });
  $('#note-down', rec.body).addEventListener('click', () =>
    download(name.value.trim() || 'anotacao.txt', ta.value));
}

/* ================= CALCULADORA ================= */
function buildCalc(rec) {
  rec.body.innerHTML = `<div class="app">
    <div class="calc-display" id="calc-d">0</div>
    <div class="calc-grid" id="calc-g"></div>
  </div>`;
  const disp = $('#calc-d', rec.body);
  let cur = '0', acc = null, op = null, fresh = true;
  const calc = (a, b, o) => o === '+' ? a + b : o === '−' ? a - b :
    o === '×' ? a * b : o === '÷' ? (b === 0 ? NaN : a / b) : b;
  const show = v => { disp.textContent = isNaN(v) ? 'erro' :
    String(Math.round(v * 1e10) / 1e10); };
  const press = k => {
    if (/[0-9]/.test(k)) { cur = fresh || cur === '0' ? k : cur + k; fresh = false; }
    else if (k === ',') { if (fresh) { cur = '0,'; fresh = false; }
      else if (!cur.includes(',')) cur += ','; }
    else if (k === 'C') { cur = '0'; acc = null; op = null; fresh = true; }
    else if (k === '⌫') { cur = cur.length > 1 ? cur.slice(0, -1) : '0'; }
    else if (k === '%') { cur = String(parseFloat(cur.replace(',', '.')) / 100).replace('.', ','); }
    else if (k === '=') {
      if (op !== null && acc !== null) {
        cur = String(calc(acc, parseFloat(cur.replace(',', '.')), op)).replace('.', ',');
        acc = null; op = null; fresh = true;
      }
    } else {
      const v = parseFloat(cur.replace(',', '.'));
      acc = (op !== null && acc !== null && !fresh) ? calc(acc, v, op) : v;
      op = k; fresh = true; cur = String(acc).replace('.', ',');
    }
    disp.textContent = cur;
  };
  ['C', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−',
   '1', '2', '3', '+', '0', ',', '='].forEach(k => {
    const b = document.createElement('button');
    b.textContent = k;
    if ('÷×−+'.includes(k)) b.className = 'op';
    if (k === '=') { b.className = 'eq'; b.style.gridColumn = 'span 2'; }
    b.addEventListener('click', () => press(k));
    $('#calc-g', rec.body).appendChild(b);
  });
}

/* ================= GUIA ================= */
function buildGuide(rec) {
  const cmds = [
    ['node -v && npm -v && npx -v', 'prova que Node, npm e npx já vêm de fábrica'],
    ['python3 --version', 'Python também já vem instalado'],
    ['ls -la && pwd', 'onde você está e o que tem na pasta'],
    ['echo "oi do Ferreira OS" > oi.txt && cat oi.txt', 'cria arquivo — recarrega a página e ele continua lá'],
    ['mkdir projeto && cd projeto && npm init -y', 'começa um projeto Node de verdade'],
    ['vim arquivo.txt', 'editor de texto dentro do Debian (sair: Esc, :q!, Enter)'],
    ['df -h && free -m', 'disco e memória da máquina'],
    ['cat /etc/os-release', 'qual Linux é esse, de verdade'],
  ];
  rec.body.innerHTML = `<div class="app">
    <h2>Guia de comandos</h2>
    <p>Clica num comando que ele roda sozinho no Terminal. É Linux de verdade, não simulação.</p>
    <div style="display:flex;flex-direction:column;gap:9px;overflow:auto"></div>
  </div>`;
  const box = rec.body.querySelector('.app > div');
  cmds.forEach(([cmd, desc]) => {
    const b = document.createElement('button');
    b.className = 'guide-cmd';
    b.innerHTML = `<span><code></code><small></small></span>`;
    $('code', b).textContent = cmd;
    $('small', b).textContent = desc;
    b.addEventListener('click', () => { openApp('terminal'); setTimeout(() => typeInTerm(cmd + '\n'), 350); });
    box.appendChild(b);
  });
}

/* ================= BACKUP EXPORTÁVEL =================
   Exporta TODO o estado local (disco do Debian em IndexedDB + arquivos da
   casca) num arquivo .json pra baixar, e importa de volta. É a camada de
   sincronização: hoje arquivo manual; amanhã o mesmo pacote sobe pra nuvem
   atrás de login (ver README). Nada sai do navegador sem o usuário mandar. */
function bufToB64(buf) {
  const bytes = new Uint8Array(buf); let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function b64ToBuf(b64) {
  const s = atob(b64), bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes.buffer;
}
function encodeVal(v) {
  if (v instanceof ArrayBuffer) return { __t: 'buf', d: bufToB64(v) };
  if (ArrayBuffer.isView(v)) return { __t: 'view', c: v.constructor.name, d: bufToB64(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)) };
  if (Array.isArray(v)) return v.map(encodeVal);
  if (v && typeof v === 'object') {
    const o = {}; for (const k in v) o[k] = encodeVal(v[k]); return o;
  }
  return v;
}
function decodeVal(v) {
  if (Array.isArray(v)) return v.map(decodeVal);
  if (v && typeof v === 'object') {
    if (v.__t === 'buf') return b64ToBuf(v.d);
    if (v.__t === 'view') return new (window[v.c] || Uint8Array)(b64ToBuf(v.d));
    const o = {}; for (const k in v) o[k] = decodeVal(v[k]); return o;
  }
  return v;
}
function idbOpen(name, version) {
  return new Promise((res, rej) => {
    const r = version ? indexedDB.open(name, version) : indexedDB.open(name);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function exportBackup() {
  const pkg = { app: 'ferreira-os', versao: 1, criadoEm: new Date().toISOString(),
                localStorage: {}, indexedDB: {} };
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith('ferreira-os')) pkg.localStorage[k] = localStorage.getItem(k);
  }
  const dbs = indexedDB.databases ? await indexedDB.databases() : [];
  for (const info of dbs) {
    if (!info.name || info.name === 'ferreira-os-staging') continue;
    const db = await idbOpen(info.name);
    const dump = { version: db.version, stores: {} };
    for (const storeName of db.objectStoreNames) {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const keys = await new Promise((res, rej) => {
        const r = store.getAllKeys(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      });
      const vals = await new Promise((res, rej) => {
        const r = store.getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      });
      dump.stores[storeName] = {
        keyPath: store.keyPath, autoIncrement: store.autoIncrement,
        entries: keys.map((k, i) => [encodeVal(k), encodeVal(vals[i])]),
      };
    }
    db.close();
    pkg.indexedDB[info.name] = dump;
  }
  const blob = new Blob([JSON.stringify(pkg)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'ferreira-os-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return blob.size;
}
async function importBackup(file) {
  const pkg = JSON.parse(await file.text());
  if (pkg.app !== 'ferreira-os') throw new Error('arquivo não é backup do Ferreira OS');
  for (const [k, v] of Object.entries(pkg.localStorage || {})) localStorage.setItem(k, v);
  for (const [name, dump] of Object.entries(pkg.indexedDB || {})) {
    await new Promise(res => {
      const r = indexedDB.deleteDatabase(name);
      r.onsuccess = r.onerror = r.onblocked = () => res();
    });
    const db = await new Promise((res, rej) => {
      const r = indexedDB.open(name, dump.version || 1);
      r.onupgradeneeded = () => {
        for (const [storeName, s] of Object.entries(dump.stores)) {
          if (!r.result.objectStoreNames.contains(storeName))
            r.result.createObjectStore(storeName,
              { keyPath: s.keyPath || undefined, autoIncrement: !!s.autoIncrement });
        }
      };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    for (const [storeName, s] of Object.entries(dump.stores)) {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const [k, v] of s.entries) {
        const val = decodeVal(v);
        if (s.keyPath) store.put(val); else store.put(val, decodeVal(k));
      }
      await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    }
    db.close();
  }
}
window.__fosExport = exportBackup; // gancho de teste automatizado

/* Importação/reset com o disco aberto travariam no IndexedDB. Então:
   o backup vai pra um banco de staging, a página recarrega, e no boot
   (antes do terminal) a operação roda e o staging é apagado. */
async function stageImport(file) {
  const db = await new Promise((res, rej) => {
    const r = indexedDB.open('ferreira-os-staging', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pkg');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  await new Promise((res, rej) => {
    const tx = db.transaction('pkg', 'readwrite');
    tx.objectStore('pkg').put(file, 'backup');
    tx.oncomplete = res; tx.onerror = () => rej(tx.error);
  });
  db.close();
  localStorage.setItem('ferreira-os-import-pendente', '1');
}
async function bootPendingOps() {
  if (localStorage.getItem('ferreira-os-reset-pendente')) {
    localStorage.removeItem('ferreira-os-reset-pendente');
    const dbs = indexedDB.databases ? await indexedDB.databases() : [];
    for (const d of dbs) {
      if (!d.name || d.name === 'ferreira-os-staging') continue;
      await new Promise(res => {
        const r = indexedDB.deleteDatabase(d.name);
        r.onsuccess = r.onerror = r.onblocked = () => res();
      });
    }
    Object.keys(localStorage)
      .filter(k => k.startsWith('ferreira-os'))
      .forEach(k => localStorage.removeItem(k));
  }
  if (localStorage.getItem('ferreira-os-import-pendente')) {
    localStorage.removeItem('ferreira-os-import-pendente');
    try {
      const db = await idbOpen('ferreira-os-staging');
      const file = await new Promise((res, rej) => {
        const r = db.transaction('pkg').objectStore('pkg').get('backup');
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      });
      db.close();
      if (file) await importBackup(file);
    } catch (e) { console.error('import pendente falhou', e); }
    await new Promise(res => {
      const r = indexedDB.deleteDatabase('ferreira-os-staging');
      r.onsuccess = r.onerror = r.onblocked = () => res();
    });
  }
}

/* ================= SOBRE ================= */
function buildAbout(rec) {
  rec.body.innerHTML = `<div class="app" style="overflow:auto">
    <h2>Ferreira OS 1.0</h2>
    <p>Um PC com <b>Linux x86 de verdade</b> rodando dentro da aba do navegador.
       Sem servidor, sem instalar nada, sem conta. Quem faz o trabalho é o
       computador de quem abre a página.</p>
    <dl class="spec">
      <div><dt>sistema</dt><dd>Debian x86 (CheerpX/WebVM)</dd></div>
      <div><dt>de fábrica</dt><dd>Node · npm · npx · Python 3 · vim</dd></div>
      <div><dt>disco</dt><dd>IndexedDB deste navegador</dd></div>
      <div><dt>servidor</dt><dd>nenhum</dd></div>
      <div><dt>custo</dt><dd>R$ 0</dd></div>
      <div><dt>feito por</dt><dd>Anthony Ferreira — Mogi das Cruzes, SP</dd></div>
    </dl>
    <p class="ok"><b>Instalou, ficou.</b> Programa instalado e arquivo criado no Debian
       sobrevivem a recarregar a página e a fechar e abrir o navegador —
       neste aparelho, neste navegador.</p>
    <p class="warn"><b>Limites honestos:</b> outro aparelho não enxerga este disco;
       limpar os dados do site apaga tudo; o navegador impõe uma cota de
       armazenamento. Programa de Windows (.exe/.msi) não roda aqui — isso é
       Linux. A rede da máquina vem desligada: instalar pacote novo com
       <span class="mono">apt</span> pede conectar via Tailscale (passo a passo no README).</p>
    <div class="row">
      <button class="btn" id="about-term">abrir o Terminal</button>
      <button class="btn ghost" id="about-export">⬇ exportar backup</button>
      <button class="btn ghost" id="about-import">⬆ importar backup</button>
      <input type="file" id="about-file" accept="application/json,.json" hidden>
      <button class="btn ghost" id="about-reset">resetar máquina (fábrica)</button>
    </div>
    <p class="mono" id="about-msg"></p>
  </div>`;
  $('#about-term', rec.body).addEventListener('click', () => openApp('terminal'));
  $('#about-reset', rec.body).addEventListener('click', resetMachine);
  const msg = $('#about-msg', rec.body);
  $('#about-export', rec.body).addEventListener('click', async () => {
    msg.textContent = 'gerando backup…';
    try {
      const size = await exportBackup();
      msg.textContent = 'backup baixado (' + (size / 1048576).toFixed(1) +
        ' MB). Guarda esse arquivo: ele é a tua máquina inteira.';
    } catch (e) { msg.textContent = 'falhou: ' + e.message; }
  });
  const fileInput = $('#about-file', rec.body);
  $('#about-import', rec.body).addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    if (!fileInput.files[0]) return;
    if (!confirm('Importar backup substitui a máquina atual neste navegador. Continuar?')) return;
    msg.textContent = 'preparando restauração…';
    try {
      await stageImport(fileInput.files[0]);
      msg.textContent = 'recarregando pra restaurar…';
      setTimeout(() => location.reload(), 600);
    } catch (e) { msg.textContent = 'falhou: ' + e.message; }
  });
}

function clampWindows() {
  const area = $('#windows').getBoundingClientRect();
  wins.forEach(rec => {
    if (rec.node.classList.contains('maxed')) return;
    rec.node.style.width = Math.min(rec.node.offsetWidth, area.width - 12) + 'px';
    rec.node.style.height = Math.min(rec.node.offsetHeight, area.height - 12) + 'px';
    rec.node.style.left = Math.max(4, Math.min(rec.node.offsetLeft,
      area.width - rec.node.offsetWidth - 4)) + 'px';
    rec.node.style.top = Math.max(4, Math.min(rec.node.offsetTop,
      area.height - rec.node.offsetHeight - 4)) + 'px';
  });
  fitTerm();
}
window.addEventListener('resize', clampWindows);
window.addEventListener('orientationchange', clampWindows);
if (window.visualViewport) visualViewport.addEventListener('resize', clampWindows);
bootPendingOps().then(runBoot, runBoot);
