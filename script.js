const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rand = (a, b) => a + Math.random() * (b - a);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- content ---------- */
const TINS = [
  { name: 'The Warning Tap', short: 'Warning Tap', words: ['tap'], c: 'var(--yolk)', t: 'var(--ink)', copy: 'Barely touches you. You’ll think about it all day.', force: 0.4 },
  { name: 'The Bap', short: 'Bap', words: ['BAP', 'THWAP', 'BONK'], c: 'var(--red)', t: '#fff', copy: 'The house classic. Claws in, eye contact held throughout.', force: 1 },
  { name: 'The Triple', short: 'Triple', words: ['ONE', 'TWO', 'THREE'], c: 'var(--pink)', t: 'var(--ink)', copy: 'Three in a row, before you can say sorry. You weren’t going to anyway.', force: 0.9 },
  { name: 'The 4 A.M.', short: '4 A.M.', words: ['WAKE UP'], c: '#24386b', t: '#fff', so: 0.6, copy: 'Served in total darkness, for no reason, while you sleep.', force: 1.3 },
];
// The form offers the first three. The rest stay so links that were already sent keep working.
const SAMPLES = 3;
const CRIMES = [
  'said “just one more episode” and then watched four',
  'ate the last slice and said nothing',
  'replied “haha” to a very long message',
  'left one sip of milk in the carton',
  'said “on my way” from the shower',
  'closed the bathroom door while he was outside it',
  'touched the belly',
];
const TALLY = [
  'You haven’t been smacked yet. It shows.',
  '1 smack taken. You had it coming.',
  '2 smacks taken. He’s just warming up.',
  '3 smacks taken. You could stop, you know.',
];

/* ---------- sound (made on the fly, no audio files) ---------- */
let soundOn = true, ac;
function audio() {
  if (!soundOn) return null;
  ac ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function noise(ctx, dur, freq, vol, at = 0) {
  const t = ctx.currentTime + at, n = ctx.sampleRate * dur;
  const buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.7; g.gain.value = vol;
  s.connect(f).connect(g).connect(ctx.destination); s.start(t);
}
function tone(ctx, from, to, dur, vol, type = 'sine', at = 0) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
function smackSound(force) {
  const c = audio(); if (!c) return;
  noise(c, 0.16, 1400, 0.7 * force); tone(c, 170, 45, 0.2, 0.5 * force);
}
function crashSound() {
  const c = audio(); if (!c) return;
  noise(c, 0.4, 3800, 0.4);
  for (let i = 0; i < 6; i++) tone(c, rand(1800, 4800), rand(1500, 3000), rand(0.08, 0.3), 0.06, 'triangle', i * 0.045);
}
$('sound').addEventListener('click', () => {
  soundOn = !soundOn;
  $('sound').textContent = soundOn ? 'Sound on' : 'Sound off';
  $('sound').setAttribute('aria-pressed', soundOn);
});

/* ---------- the smack ---------- */
const letters = [...document.querySelectorAll('.title i')];
const armEl = document.querySelector('.cat-arm');
let busy = false, count = 0;

function drawStar() {
  const pts = [], n = 15;
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? rand(118, 138) : rand(168, 196), a = (i / (n * 2)) * Math.PI * 2;
    pts.push(`${(200 + r * Math.cos(a)).toFixed(1)},${(200 + r * Math.sin(a)).toFixed(1)}`);
  }
  $('star').setAttribute('points', pts.join(' '));
}

function dropLetters(n) {
  let up = letters.filter((l) => !l.fall);
  if (!up.length) { restoreLetters(); return; }
  const floor = document.querySelector('.hero').getBoundingClientRect().bottom;
  // the ones nearest the paw go first
  up.sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right).slice(0, n).forEach((l, i) => {
    const drop = floor - l.getBoundingClientRect().bottom + rand(-34, 12);
    const spin = rand(-75, 40), dx = rand(-70, 10);
    l.fall = l.animate([
      { transform: 'none', easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: `translate(${dx * 0.7}px,${drop}px) rotate(${spin}deg)`, offset: 0.6, easing: 'ease-out' },
      { transform: `translate(${dx * 0.9}px,${drop - 46}px) rotate(${spin * 1.15}deg)`, offset: 0.78, easing: 'ease-in' },
      { transform: `translate(${dx}px,${drop}px) rotate(${spin * 1.2}deg)` },
    ], { duration: 850, delay: i * 60, fill: 'forwards' });
  });
}
function restoreLetters() {
  letters.forEach((l) => {
    if (!l.fall) return;
    const from = getComputedStyle(l).transform;
    l.fall.cancel(); l.fall = null;
    if (!calm.matches) l.animate([{ transform: from }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.3,1.5,.5,1)' });
  });
}
function knockCrooked(force) {
  document.querySelectorAll('[data-loose]').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const max = (r.width > 420 ? 4 : 9) * force;
    el.style.rotate = `${rand(max * 0.4, max) * (Math.random() < 0.5 ? -1 : 1)}deg`;
    el.style.translate = `0 ${rand(0, 8) * force}px`;
  });
  $('tidy').hidden = false;
}

async function smack(word, force) {
  const fx = $('fx');
  $('word').textContent = word;
  drawStar();
  fx.classList.add('on');
  count++;
  $('tally').textContent = TALLY[count] || `${count} smacks taken. ${count > 9 ? 'He respects you now. A little.' : 'He can do this all day.'}`;

  if (calm.matches) {
    smackSound(force);
    $('bang').style.opacity = 1;
    await wait(700);
    $('bang').style.opacity = 0;
    fx.classList.remove('on');
    return;
  }

  armEl.animate([
    { transform: 'rotate(0)' }, { transform: 'rotate(16deg)', offset: 0.25, easing: 'cubic-bezier(.7,0,1,1)' },
    { transform: 'rotate(-72deg) scale(1.35)', offset: 0.5 }, { transform: 'rotate(-60deg) scale(1.25)', offset: 0.65 }, { transform: 'rotate(0)' },
  ], { duration: 640 });
  $('cat').animate([{ transform: 'none' }, { transform: 'rotate(2deg)', offset: 0.25 }, { transform: 'rotate(-5deg) scale(1.05)', offset: 0.5 }, { transform: 'none' }], { duration: 640 });

  const low = force < 0.5;
  $('giant').animate([
    { transform: 'rotate(75deg)', opacity: 1, easing: 'cubic-bezier(.6,0,1,.8)' },
    { transform: `translateY(${low ? 32 : 0}%) rotate(${low ? 6 : -7}deg)`, opacity: 1, offset: 0.4 },
    { transform: `translateY(${low ? 33 : 3}%) rotate(${low ? 5 : -10}deg)`, opacity: 1, offset: 0.58, easing: 'ease-in' },
    { transform: 'translateY(40%) rotate(70deg)', opacity: 1 },
  ], { duration: 620, delay: 90, fill: 'none' });

  await wait(330);
  smackSound(force);
  navigator.vibrate?.(40 * force);
  const k = 26 * force;
  $('page').animate([
    { transform: 'none' }, { transform: `translate(${-k}px,${k * 0.4}px) rotate(${-1.4 * force}deg)` },
    { transform: `translate(${k * 0.6}px,${-k * 0.3}px) rotate(${0.8 * force}deg)` },
    { transform: `translate(${-k * 0.3}px,0)` }, { transform: 'none' },
  ], { duration: 380 });
  $('bang').animate([
    { transform: 'scale(.3) rotate(-20deg)', opacity: 1 }, { transform: `scale(${low ? 0.55 : 1.06})`, opacity: 1, offset: 0.18 },
    { transform: `scale(${low ? 0.5 : 1})`, opacity: 1, offset: 0.75 }, { transform: `scale(${low ? 0.45 : 0.9}) rotate(6deg)`, opacity: 0 },
  ], { duration: 720 });
  if (!low) dropLetters(force > 1 ? 4 : 2);
  knockCrooked(force);
  await wait(420);
}

async function lightsOut() {
  const night = $('night'), eyes = night.querySelectorAll('b');
  $('fx').classList.add('on');
  const o = { fill: 'forwards', duration: calm.matches ? 1 : 350 };
  const a = [night.animate([{ opacity: 0 }, { opacity: 1 }], o)];
  await wait(1100);
  eyes.forEach((e) => a.push(e.animate([{ scale: '1 0' }, { scale: '1 1' }], { ...o, duration: calm.matches ? 1 : 160 })));
  await wait(1000);
  return () => a.forEach((x) => x.cancel());
}

async function serve(i) {
  if (busy) return;
  busy = true;
  audio();
  const tin = TINS[i];
  const lightsOn = i === 3 ? await lightsOut() : null;
  if (i === 2) {
    for (const w of tin.words) await smack(w, tin.force);
  } else {
    const hit = smack(tin.words[count % tin.words.length], tin.force);
    if (lightsOn) setTimeout(lightsOn, 330);
    await hit;
  }
  await wait(320);
  $('fx').classList.remove('on');
  busy = false;
}

$('tidy').addEventListener('click', () => {
  document.querySelectorAll('[data-loose]').forEach((el) => { el.style.rotate = ''; el.style.translate = ''; });
  restoreLetters();
  $('tidy').hidden = true;
});
document.querySelectorAll('[data-serve]').forEach((b) => b.addEventListener('click', () => serve(+b.dataset.serve)));

/* ---------- tins ---------- */
TINS.forEach((t, i) => {
  const li = document.createElement('li');
  li.className = 'tin';
  li.innerHTML = `
    <div class="can" style="--c:${t.c};--t:${t.t};--so:${t.so || 0.2}">
      <div class="can-in">${'<img src="assets/paw.webp" width="164" height="365" alt="" loading="lazy">'.repeat(4)}</div>
      <div class="lid"><span class="lid-front"><h3>${t.name}</h3><span class="ring"></span></span><span class="lid-back"></span></div>
    </div>
    <p>${t.copy}</p>
    <button type="button" class="btn btn-line" data-loose aria-label="Open ${t.name}">Open this one</button>`;
  const open = async () => {
    if (busy) return;
    li.classList.add('open');
    await wait(calm.matches ? 0 : 480);
    await serve(i);
    await wait(500);
    li.classList.remove('open');
  };
  li.querySelector('.can').addEventListener('click', open);
  li.querySelector('.btn').addEventListener('click', open);
  $('tinList').append(li);
});

/* ---------- shelf ---------- */
const S = 'stroke="#16203A" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const ITEMS = [
  { name: 'favourite mug', gone: 'Your favourite mug. It was a gift, wasn’t it?', svg: `<svg viewBox="0 0 120 110"><path d="M84 38h12a16 16 0 0 1 0 40H84" fill="none" ${S}/><path d="M12 18h74v74a14 14 0 0 1-14 14H26a14 14 0 0 1-14-14z" fill="#E5341D" ${S}/><path d="M49 78C22 60 32 44 42 44c5 0 7 4 7 7 0-3 3-7 8-7 10 0 18 16-8 34z" fill="#fff"/></svg>` },
  { name: 'full glass of water', gone: 'A full glass of water. Near the laptop. Lovely.', svg: `<svg viewBox="0 0 120 130"><path d="M24 8h72l-9 119H33z" fill="#fff" ${S}/><path d="M29 42q15-9 31 0t31 0l-6 82H35z" fill="#6FB4E8"/><path d="M24 8h72l-9 119H33z" fill="none" ${S}/></svg>` },
  { name: 'house plant', gone: 'The plant. You’d only just got it to grow.', svg: `<svg viewBox="0 0 120 190"><path d="M60 122C58 80 40 60 14 52c0 34 18 56 46 70zM60 122c-4-50 6-84 22-112 18 36 12 80-22 112zM60 122c8-24 24-36 48-38-2 26-20 38-48 38z" fill="#3F8F5B" ${S}/><path d="M22 120h76l-9 67H31z" fill="#FF9EB5" ${S}/><path d="M16 110h88v20H16z" fill="#FF9EB5" ${S}/></svg>` },
  { name: 'alarm clock', gone: 'The alarm clock. He does that job now.', svg: `<svg viewBox="0 0 120 130"><path d="M30 112l-10 15M90 112l10 15" ${S}/><path d="M14 40a20 20 0 0 1 32-22zM106 40a20 20 0 0 0-32-22z" fill="#FFC93C" ${S}/><circle cx="60" cy="70" r="48" fill="#FFC93C" ${S}/><circle cx="60" cy="70" r="33" fill="#fff" ${S}/><path d="M60 70V50M60 70l13 8" ${S}/></svg>` },
  { name: 'grandma’s vase', gone: 'Grandma’s vase. He looked right at you.', svg: `<svg viewBox="0 0 120 180"><path d="M42 8h36l-6 40c36 18 44 40 38 70-5 26-16 44-24 59H34c-8-15-19-33-24-59-6-30 2-52 38-70z" fill="#fff" ${S}/><path d="M11 104q12-14 24 0t25 0 25 0 25 0M14 126q12-14 23 0t23 0 23 0 23 0" fill="none" stroke="#2458A6" stroke-width="7"/><path d="M36 8h48" ${S}/></svg>` },
];
let left = ITEMS.length, pushing = false;

ITEMS.forEach((it) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'item';
  b.setAttribute('aria-label', `Let him push the ${it.name} off`);
  b.innerHTML = it.svg.replace('<svg', '<svg aria-hidden="true"');
  b.addEventListener('click', () => push(b, it));
  $('items').append(b);
});

async function push(b, it) {
  if (pushing || b.classList.contains('gone')) return;
  pushing = true;
  audio();
  if (!calm.matches) {
    const reach = $('reach'), stage = $('stage').getBoundingClientRect(), r = b.getBoundingClientRect();
    const x = r.left - stage.left - reach.offsetWidth * 0.72, go = r.width * 0.75;
    const T = (dx, y) => `${x + dx}px ${y}`;
    const up = '-105%', down = '0px';
    const paw = reach.animate([
      { translate: T(-10, up), easing: 'cubic-bezier(.2,.9,.3,1)' },
      { translate: T(-10, down), offset: 0.32 },
      { translate: T(-10, down), offset: 0.46, easing: 'ease-in' },
      { translate: T(go, down), offset: 0.64 },
      { translate: T(go, down), offset: 0.78, easing: 'ease-in' },
      { translate: T(go, up) },
    ], { duration: 1500 });
    await wait(720);
    await b.animate([
      { transform: 'none', easing: 'ease-in' },
      { transform: `translateX(${go * 0.8}px) rotate(14deg)`, offset: 0.38, easing: 'cubic-bezier(.5,0,1,.7)' },
      { transform: `translate(${go * 1.3}px,${stage.height}px) rotate(120deg)` },
    ], { duration: 680 }).finished;
    b.classList.add('gone');
    crashSound();
    done();
    await paw.finished;
  } else {
    b.classList.add('gone'); crashSound(); done();
  }
  pushing = false;

  function done() {
    left--;
    $('shelfStatus').textContent = left ? it.gone : 'Nothing left. He’s never been happier.';
    $('restock').hidden = left > 0;
    if (!left) $('restock').focus({ preventScroll: true });
  }
}
$('restock').addEventListener('click', () => {
  document.querySelectorAll('.item').forEach((b, i) => {
    b.classList.remove('gone');
    if (!calm.matches) b.animate([{ transform: 'translateY(-60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350, delay: i * 70, fill: 'backwards', easing: 'cubic-bezier(.3,1.5,.5,1)' });
  });
  left = ITEMS.length;
  $('restock').hidden = true;
  $('shelfStatus').textContent = 'You put it all back. In the same place. Interesting.';
  document.querySelector('.item').focus({ preventScroll: true });
});

/* ---------- send one ---------- */
CRIMES.slice(0, SAMPLES).forEach((c, i) => {
  const l = document.createElement('label');
  l.className = 'pick';
  l.innerHTML = `<input type="radio" name="why" value="${i}"${i ? '' : ' checked'}><span></span>`;
  l.querySelector('span').textContent = `They ${c}`;
  $('ownPick').closest('label').before(l);
});
TINS.forEach((t, i) => $('tin').add(new Option(t.name, i)));
$('tin').value = 1;

const clean = (s) => (s || '').trim().slice(0, 18);
// "They forgot my birthday." becomes "forgot my birthday", so it reads properly after "You"
const cleanWhy = (s) => (s || '').replace(/\s+/g, ' ').trim().slice(0, 80).replace(/^(they|you|he|she)\s+/i, '').replace(/[\s.!,]+$/, '');
const picked = () => $('form').elements.why.value;
function fillNotice() {
  const own = picked() === 'own';
  $('ownBox').hidden = !own;
  $('nTo').textContent = `Dear ${clean($('who').value) || 'you'},`;
  $('nWhy').textContent = own ? cleanWhy($('own').value) || 'know what you did' : CRIMES[picked()];
  $('nTin').textContent = TINS[$('tin').value].short;
  $('formStatus').textContent = '';
}
$('form').addEventListener('input', fillNotice);
$('ownPick').addEventListener('click', () => $('own').focus());
fillNotice();

$('tryIt').addEventListener('click', () => serve(+$('tin').value));
$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = clean($('who').value);
  if (!name) { $('formStatus').textContent = 'He needs a name first.'; $('who').focus(); return; }
  const own = picked() === 'own', said = cleanWhy($('own').value);
  if (own && !said) { $('formStatus').textContent = 'Tell him what they did first.'; $('own').focus(); return; }
  // kept after the #, so nothing typed here ever reaches a server
  const link = `${location.href.split('#')[0]}#${new URLSearchParams({ to: name, ...(own ? { said } : { why: picked() }), tin: $('tin').value })}`;
  try {
    await navigator.clipboard.writeText(link);
    $('formStatus').textContent = `Link copied. Send it to ${name} and act normal.`;
  } catch {
    $('formStatus').textContent = `Copy this link: ${link}`;
  }
});

/* someone opened a link that was sent to them */
function checkDelivery() {
  const p = new URLSearchParams(location.hash.slice(1)), to = clean(p.get('to'));
  if (!to) return;
  const why = cleanWhy(p.get('said')) || CRIMES[p.get('why')] || CRIMES[0], tin = TINS[p.get('tin')] ? +p.get('tin') : 1;
  $('dTo').textContent = `${to}, you know what you did`;
  $('dWhy').textContent = `You ${why}. Someone told the cat. You are owed one ${TINS[tin].short}.`;
  $('accept').onclick = () => $('delivery').close();
  $('delivery').onclose = () => {
    history.replaceState(null, '', location.pathname + location.search);
    scrollTo(0, 0);
    serve(tin);
  };
  if (!$('delivery').open) $('delivery').showModal();
}
addEventListener('hashchange', checkDelivery);
checkDelivery();
