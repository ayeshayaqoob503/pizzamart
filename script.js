/* ===== Pizza Mart - script.js (works on all pages) ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = n => 'Rs ' + Math.round(n).toLocaleString('en-PK');

/* ---------- "Database" (localStorage). See README notes for a real DB ---------- */
const db = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
};
let cart = db.get('pm_cart', []);

/* ---------- Menu data: [category, subcategory, name, price, emoji, rating] ---------- */
const CATS = {
  Pizza: '#ff3b30', Shawarma: '#ff9500', Burger: '#ff2d87',
  Pasta: '#00b894', 'Fast Food': '#1e90ff', 'Cold Drinks': '#8e44ad'
};
const RAW = [
  ['Pizza', 'Chicken', 'Chicken Tikka Pizza', 1200, '🍕', 4.8], ['Pizza', 'Chicken', 'Fajita Pizza', 1150, '🍕', 4.6],
  ['Pizza', 'Chicken', 'BBQ Chicken Pizza', 1300, '🍕', 4.7], ['Pizza', 'Veggie', 'Garden Veggie Pizza', 950, '🥬', 4.2],
  ['Pizza', 'Cheese', 'Cheese Lover Pizza', 1000, '🧀', 4.9], ['Pizza', 'Cheese', 'Pepperoni Pizza', 1400, '🍕', 4.5],
  ['Shawarma', 'Chicken', 'Zinger Shawarma', 280, '🌯', 4.7], ['Shawarma', 'Chicken', 'Chicken Cheese Shawarma', 320, '🌯', 4.6],
  ['Shawarma', 'Beef', 'Beef Shawarma', 380, '🌯', 4.4], ['Shawarma', 'Platter', 'Shawarma Platter', 650, '🍽️', 4.8],
  ['Burger', 'Chicken', 'Zinger Burger', 420, '🍔', 4.8], ['Burger', 'Chicken', 'Crispy Chicken Burger', 380, '🍔', 4.5],
  ['Burger', 'Beef', 'Double Beef Burger', 550, '🍔', 4.7], ['Burger', 'Beef', 'Smash Burger', 480, '🍔', 4.6],
  ['Pasta', 'Creamy', 'Creamy Alfredo', 550, '🍝', 4.7], ['Pasta', 'Creamy', 'Chicken Mushroom Pasta', 620, '🍝', 4.5],
  ['Pasta', 'Spicy', 'Fajita Pasta', 580, '🍝', 4.4], ['Pasta', 'Spicy', 'Arrabbiata Pasta', 520, '🍝', 4.3],
  ['Fast Food', 'Fries', 'Loaded Fries', 250, '🍟', 4.6], ['Fast Food', 'Fries', 'Masala Fries', 180, '🍟', 4.3],
  ['Fast Food', 'Wings', 'Hot Wings (6 pcs)', 450, '🍗', 4.8], ['Fast Food', 'Nuggets', 'Chicken Nuggets (10)', 400, '🍗', 4.4],
  ['Fast Food', 'Wraps', 'Crunch Wrap', 350, '🌮', 4.5], ['Fast Food', 'Nuggets', 'Chicken Popcorn', 380, '🍿', 4.5],
  ['Cold Drinks', 'Soft Drinks', 'Cola 1.5L', 220, '🥤', 4.2], ['Cold Drinks', 'Soft Drinks', 'Sprite 500ml', 100, '🥤', 4.1],
  ['Cold Drinks', 'Shakes', 'Chocolate Shake', 350, '🥛', 4.8], ['Cold Drinks', 'Shakes', 'Strawberry Shake', 350, '🍓', 4.6],
  ['Cold Drinks', 'Mocktails', 'Mint Margarita', 150, '🍹', 4.7], ['Cold Drinks', 'Mocktails', 'Blue Lagoon', 220, '🧊', 4.5]
];
const PRODUCTS = RAW.map((r, i) => ({ id: 'p' + i, cat: r[0], sub: r[1], name: r[2], price: r[3], emoji: r[4], rating: r[5], color: CATS[r[0]] }));
const DEALS = [
  { id: 'd1', name: 'Student Combo', price: 699, old: 950, emoji: '🍔', color: '#ff9500', sub: 'Burger + Fries + Drink' },
  { id: 'd2', name: 'Family Feast', price: 2499, old: 3200, emoji: '🍕', color: '#ff3b30', sub: '2 Large Pizzas + Wings + 1.5L' },
  { id: 'd3', name: 'Shawarma Duo', price: 549, old: 700, emoji: '🌯', color: '#00b894', sub: '2 Shawarmas + 2 Drinks' },
  { id: 'd4', name: 'Pasta Night', price: 999, old: 1300, emoji: '🍝', color: '#ff2d87', sub: '2 Pastas + Garlic Bread' }
];
const ALL = [...PRODUCTS, ...DEALS];

/* ---------- Toast ---------- */
function toast(msg) {
  let t = $('.toast') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast' }));
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------- Inject shared UI: cart drawer, auth modal, payment modal ---------- */
document.body.insertAdjacentHTML('beforeend', `
<div id="overlay"></div>
<aside id="drawer" class="drawer" aria-label="Cart">
  <div class="head"><h2>Your cart</h2><button data-close aria-label="Close">✕</button></div>
  <div id="cartBody"></div>
</aside>
<section id="authModal" class="modal" aria-label="Account">
  <div class="head"><h2 id="authTitle">Welcome back</h2><button data-close aria-label="Close">✕</button></div>
  <div class="auth-tabs"><button data-tab="signin" class="active">Sign In</button><button data-tab="signup">Sign Up</button></div>
  <form id="signinForm" novalidate>
    <label>Email <input name="email" type="email" autocomplete="email"><span class="err"></span></label>
    <label>Password <input name="password" type="password" autocomplete="current-password"><span class="err"></span></label>
    <button class="btn" type="submit">Sign In</button>
  </form>
  <form id="signupForm" novalidate hidden>
    <label>Full name <input name="name" type="text" autocomplete="name"><span class="err"></span></label>
    <label>Email <input name="email" type="email" autocomplete="email"><span class="err"></span></label>
    <label>Password (6+ chars, letter and number) <input name="password" type="password" autocomplete="new-password"><span class="err"></span></label>
    <label>Confirm password <input name="confirm" type="password" autocomplete="new-password"><span class="err"></span></label>
    <button class="btn" type="submit">Create account</button>
  </form>
</section>
<section id="payModal" class="modal" aria-label="Payment">
  <div class="head"><h2>Checkout</h2><button data-close aria-label="Close">✕</button></div>
  <p>Total to pay: <b class="price" id="payTotal"></b></p>
  <form id="payForm" novalidate>
    <label>Delivery address <input name="address" type="text" placeholder="House, street, area, Gujrat"><span class="err"></span></label>
    <div class="pay-methods">
      <label><input type="radio" name="method" value="card" checked> 💳 Card</label>
      <label><input type="radio" name="method" value="jazz"> 📱 JazzCash / Easypaisa</label>
      <label><input type="radio" name="method" value="qr"> 🔳 Scan QR</label>
      <label><input type="radio" name="method" value="cod"> 💵 Cash on delivery</label>
    </div>
    <div class="panel" data-m="card">
      <label>Card number <input name="card" inputmode="numeric" placeholder="4242 4242 4242 4242" maxlength="19"><span class="err"></span></label>
      <label>Expiry (MM/YY) <input name="exp" placeholder="09/28" maxlength="5"><span class="err"></span></label>
      <label>CVV <input name="cvv" inputmode="numeric" maxlength="3" placeholder="123"><span class="err"></span></label>
    </div>
    <div class="panel" data-m="jazz" hidden>
      <label>Mobile account number <input name="phone" placeholder="03XX-XXXXXXX"><span class="err"></span></label>
    </div>
    <div class="panel qr" data-m="qr" hidden>
      <img id="qrImg" alt="Payment QR code"><p>Scan with your banking app, then press Pay.</p>
    </div>
    <p class="panel" data-m="cod" hidden>Pay the rider in cash when your food arrives.</p>
    <button class="btn green" type="submit" id="payBtn">Pay now</button>
    <div class="pay-bar"><i id="payBar"></i></div>
    <p class="ok" id="payOk" hidden></p>
  </form>
</section>`);

/* ---------- Generic open / close ---------- */
const overlay = $('#overlay');
function openEl(el) { el.classList.add('open'); overlay.classList.add('open'); }
function closeAll() { $$('.open').forEach(e => e.classList.remove('open')); }
overlay.onclick = closeAll;
document.addEventListener('click', e => { if (e.target.matches('[data-close]')) closeAll(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });

/* ---------- Header: burger, theme, scroll progress, active link ---------- */
$('#burger').onclick = () => $('#nav').classList.toggle('open');
const page = location.pathname.split('/').pop() || 'index.html';
$$('#nav a').forEach(a => { if (a.getAttribute('href') === page) a.classList.add('active'); });
if (db.get('pm_dark', false)) { document.body.classList.add('dark'); $('#themeBtn').textContent = '☀️'; }
$('#themeBtn').onclick = () => {
  const d = document.body.classList.toggle('dark'); db.set('pm_dark', d);
  $('#themeBtn').textContent = d ? '☀️' : '🌙';
};
addEventListener('scroll', () => {
  const h = document.documentElement;
  $('#progress').style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight || 1) * 100) + '%';
});

/* ---------- Auth (users stored in localStorage; demo only) ---------- */
const hash = s => btoa(unescape(encodeURIComponent(s)));          // demo only, NOT secure
const session = () => db.get('pm_session', null);
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function setErr(input, msg) {
  input.classList.toggle('bad', !!msg);
  const s = input.parentElement.querySelector('.err'); if (s) s.textContent = msg || '';
  return !msg;
}
function updateAuthBtn() {
  const u = session(); $('#authBtn').textContent = u ? '👤 ' + u.name.split(' ')[0] : 'Sign In';
  $('#authBtn').title = u ? 'Click to log out' : 'Sign in';
}
function showTab(t) {
  $$('.auth-tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
  $('#signinForm').hidden = t !== 'signin'; $('#signupForm').hidden = t !== 'signup';
  $('#authTitle').textContent = t === 'signin' ? 'Welcome back' : 'Create your account';
}
function openAuth(t = 'signin') { showTab(t); openEl($('#authModal')); }
$$('.auth-tabs button').forEach(b => b.onclick = () => showTab(b.dataset.tab));
$('#authBtn').onclick = () => {
  if (session()) { db.set('pm_session', null); updateAuthBtn(); toast('Logged out'); } else openAuth('signin');
};
$('#signupForm').onsubmit = e => {
  e.preventDefault(); const f = e.target, v = n => f[n].value.trim();
  const ok = [
    setErr(f.name, v('name').length < 3 ? 'Enter your full name (3+ letters)' : ''),
    setErr(f.email, emailRe.test(v('email')) ? '' : 'Enter a valid email'),
    setErr(f.password, /^(?=.*[A-Za-z])(?=.*\d).{6,}$/.test(f.password.value) ? '' : 'Use 6+ characters with a letter and a number'),
    setErr(f.confirm, f.confirm.value === f.password.value ? '' : 'Passwords do not match')
  ].every(Boolean);
  if (!ok) return;
  const users = db.get('pm_users', []), email = v('email').toLowerCase();
  if (users.some(u => u.email === email)) {            // already has an account -> go to Sign In
    toast('You already have an account. Please sign in.');
    showTab('signin'); $('#signinForm').email.value = email; return;
  }
  users.push({ name: v('name'), email, pw: hash(f.password.value) }); db.set('pm_users', users);
  db.set('pm_session', { name: v('name'), email }); f.reset(); closeAll(); updateAuthBtn(); toast('Account created. Welcome!');
};
$('#signinForm').onsubmit = e => {
  e.preventDefault(); const f = e.target, email = f.email.value.trim().toLowerCase();
  const okE = setErr(f.email, emailRe.test(email) ? '' : 'Enter a valid email');
  const okP = setErr(f.password, f.password.value ? '' : 'Enter your password');
  if (!okE || !okP) return;
  const u = db.get('pm_users', []).find(x => x.email === email);
  if (!u) { setErr(f.email, 'No account found. Please sign up.'); return; }
  if (u.pw !== hash(f.password.value)) { setErr(f.password, 'Wrong password'); return; }
  db.set('pm_session', { name: u.name, email }); f.reset(); closeAll(); updateAuthBtn(); toast('Welcome back, ' + u.name.split(' ')[0] + '!');
};
updateAuthBtn();

/* ---------- Cart ---------- */
function saveCart() { db.set('pm_cart', cart); renderCart(); }
function addToCart(id) {
  const p = ALL.find(x => x.id === id); if (!p) return;
  const i = cart.find(x => x.id === id);
  i ? i.qty++ : cart.push({ id, name: p.name, price: p.price, emoji: p.emoji, qty: 1 });
  saveCart(); toast(p.emoji + ' ' + p.name + ' added');
  $('#cartBtn').animate([{ transform: 'scale(1.4)' }, { transform: 'scale(1)' }], 300);
}
function totals() {
  const sub = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const disc = Math.round(sub * 0.2), after = sub - disc;
  const delivery = after > 0 && after < 2000 ? 150 : 0;
  return { sub, disc, delivery, total: after + delivery };
}
function renderCart() {
  $('#cartCount').textContent = cart.reduce((s, i) => s + i.qty, 0);
  const body = $('#cartBody');
  if (!cart.length) { body.innerHTML = '<p class="empty">Your cart is empty. Add something tasty!</p>'; return; }
  const t = totals();
  body.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th></th></tr></thead><tbody>
    ${cart.map(i => `<tr><td>${i.emoji} ${i.name}</td>
      <td class="qty"><button data-dec="${i.id}">−</button> ${i.qty} <button data-inc="${i.id}">+</button></td>
      <td>${money(i.price * i.qty)}</td><td><button data-rm="${i.id}" aria-label="Remove">🗑️</button></td></tr>`).join('')}
    </tbody></table></div>
    <div class="totals"><p><span>Subtotal</span><span>${money(t.sub)}</span></p>
    <p><span>20% discount</span><span>− ${money(t.disc)}</span></p>
    <p><span>Delivery ${t.delivery ? '' : '(free over Rs 2,000)'}</span><span>${money(t.delivery)}</span></p>
    <p class="grand"><span>Total</span><span>${money(t.total)}</span></p></div>
    <button class="btn green" id="checkoutBtn" style="width:100%;margin-top:12px">Checkout</button>`;
}
$('#cartBody').onclick = e => {
  const d = e.target.dataset;
  if (d.inc) cart.find(i => i.id === d.inc).qty++;
  else if (d.dec) { const i = cart.find(i => i.id === d.dec); if (--i.qty < 1) cart = cart.filter(x => x !== i); }
  else if (d.rm) cart = cart.filter(i => i.id !== d.rm);
  else if (e.target.id === 'checkoutBtn') return checkout();
  else return;
  saveCart();
};
$('#cartBtn').onclick = () => { renderCart(); openEl($('#drawer')); };

/* ---------- Checkout + payment ---------- */
function checkout() {
  if (!session()) { closeAll(); toast('Please sign in to place your order'); return openAuth('signin'); }
  const t = totals(); $('#payTotal').textContent = money(t.total);
  const data = encodeURIComponent(`PIZZAMART|${session().email}|${t.total}|${Date.now()}`);
  const img = $('#qrImg');                                  // Web API: QR code generator (external)
  img.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${data}`;
  img.onerror = () => { img.replaceWith(Object.assign(document.createElement('p'), { textContent: 'QR needs internet. Use another method.' })); };
  closeAll(); openEl($('#payModal'));
}
const luhn = n => { let s = 0, d = false; for (let i = n.length - 1; i >= 0; i--) { let x = +n[i]; if (d && (x *= 2) > 9) x -= 9; s += x; d = !d; } return s % 10 === 0; };
$('#payForm').card.addEventListener('input', e => e.target.value = e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim());
$$('#payForm [name=method]').forEach(r => r.onchange = () => $$('#payForm .panel').forEach(p => p.hidden = p.dataset.m !== r.value));
$('#payForm').onsubmit = e => {
  e.preventDefault(); const f = e.target, m = f.method.value, checks = [];
  checks.push(setErr(f.address, f.address.value.trim().length < 8 ? 'Enter your full address' : ''));
  if (m === 'card') {
    const num = f.card.value.replace(/\s/g, '');
    checks.push(setErr(f.card, num.length === 16 && luhn(num) ? '' : 'Enter a valid 16 digit card number'));
    const ok = /^(0[1-9]|1[0-2])\/\d{2}$/.test(f.exp.value); checks.push(setErr(f.exp, ok ? '' : 'Use MM/YY'));
    checks.push(setErr(f.cvv, /^\d{3}$/.test(f.cvv.value) ? '' : '3 digits'));
  }
  if (m === 'jazz') checks.push(setErr(f.phone, /^03\d{2}-?\d{7}$/.test(f.phone.value) ? '' : 'Use format 03XX-XXXXXXX'));
  if (!checks.every(Boolean)) return;
  const bar = $('#payBar'); $('#payBtn').disabled = true; $('#payBtn').textContent = 'Processing…';
  setTimeout(() => bar.style.width = '100%', 50);
  setTimeout(() => {                                         // Simulated gateway. Replace with Stripe/JazzCash server call.
    const t = totals(), id = 'PM-' + Math.floor(100000 + Math.random() * 900000);
    const orders = db.get('pm_orders', []); orders.push({ id, user: session().email, items: cart, total: t.total, method: m, date: new Date().toISOString() });
    db.set('pm_orders', orders); cart = []; saveCart();
    $('#payOk').hidden = false; $('#payOk').textContent = `✅ Order ${id} placed! Estimated delivery: 35 minutes.`;
    $('#payBtn').textContent = 'Done'; bar.style.width = '0'; toast('Order placed 🎉');
    setTimeout(() => { closeAll(); $('#payBtn').disabled = false; $('#payBtn').textContent = 'Pay now'; $('#payOk').hidden = true; f.reset(); }, 3000);
  }, 2200);
};
renderCart();

/* ---------- Home page ---------- */
if (document.body.dataset.page === 'home') {
  let cat = 'All', sub = 'All';
  const card = (p, isDeal) => `<article class="card" style="--c:${p.color}">
    <div class="pic"><em>${isDeal ? 'DEAL' : '-20%'}</em>${p.emoji}<span class="quick">Quick add ＋</span></div>
    <div class="body"><h3>${p.name}</h3><p class="sub">${isDeal ? p.sub : p.cat + ' · ' + p.sub + ' · ⭐ ' + p.rating}</p>
    <div class="row"><span class="price">${isDeal ? `<s>${money(p.old)}</s>` : ''}${money(p.price)}</span>
    <button class="add" data-add="${p.id}" aria-label="Add ${p.name}">+</button></div></div></article>`;
  $('#dealGrid').innerHTML = DEALS.map(d => card(d, true)).join('');

  function tabs() {
    $('#catTabs').innerHTML = ['All', ...Object.keys(CATS)].map(c =>
      `<button class="tab ${c === cat ? 'active' : ''}" style="background:${CATS[c] || '#2b1b12'}" data-cat="${c}">${c}</button>`).join('');
    const subs = cat === 'All' ? [] : ['All', ...new Set(PRODUCTS.filter(p => p.cat === cat).map(p => p.sub))];
    $('#subChips').innerHTML = subs.map(s => `<button class="chip ${s === sub ? 'active' : ''}" data-sub="${s}">${s}</button>`).join('');
  }
  function render() {
    const q = $('#search').value.trim().toLowerCase(), max = +$('#price').value;
    $('#priceVal').textContent = max;
    let list = PRODUCTS.filter(p => (cat === 'All' || p.cat === cat) && (sub === 'All' || p.sub === sub) &&
      p.price <= max && (p.name + p.sub + p.cat).toLowerCase().includes(q));
    const s = $('#sort').value;
    list.sort(s === 'low' ? (a, b) => a.price - b.price : s === 'high' ? (a, b) => b.price - a.price :
      s === 'az' ? (a, b) => a.name.localeCompare(b.name) : (a, b) => b.rating - a.rating);
    $('#count').textContent = list.length + ' items found';
    $('#productGrid').innerHTML = list.length ? list.map(p => card(p)).join('') : '<p class="empty">😕 Nothing matches. Try a different word or raise the max price.</p>';
  }
  $('#catTabs').onclick = e => { if (e.target.dataset.cat) { cat = e.target.dataset.cat; sub = 'All'; tabs(); render(); } };
  $('#subChips').onclick = e => { if (e.target.dataset.sub) { sub = e.target.dataset.sub; tabs(); render(); } };
  ['search', 'sort', 'price'].forEach(id => $('#' + id).addEventListener('input', render));
  document.addEventListener('click', e => { const b = e.target.closest('[data-add]'); if (b) addToCart(b.dataset.add); });
  tabs(); render();

  /* Gallery + lightbox */
  const G = [['🍕', 'Wood-fired pizza', '#ff3b30'], ['🍔', 'Smash burgers', '#ff2d87'], ['🌯', 'Fresh shawarma', '#ff9500'], ['🍝', 'Creamy pasta', '#00b894'], ['🍟', 'Golden fries', '#1e90ff'], ['🥤', 'Ice cold drinks', '#8e44ad']];
  $('#gallery').innerHTML = G.map((g, i) => `<button style="--c:${g[2]}" data-i="${i}" aria-label="${g[1]}">${g[0]}</button>`).join('');
  let gi = 0; const lb = $('#lightbox');
  const show = i => { gi = (i + G.length) % G.length; $('#lbContent').innerHTML = `${G[gi][0]}<p>${G[gi][1]}</p>`; lb.classList.add('open'); };
  $('#gallery').onclick = e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); };
  lb.onclick = e => { if (e.target === lb || e.target.matches('[data-close]')) lb.classList.remove('open'); };
  addEventListener('keydown', e => { if (!lb.classList.contains('open')) return; if (e.key === 'ArrowRight') show(gi + 1); if (e.key === 'ArrowLeft') show(gi - 1); if (e.key === 'Escape') lb.classList.remove('open'); });

  /* Offer countdown to midnight */
  setInterval(() => {
    const n = new Date(), end = new Date(n); end.setHours(24, 0, 0, 0);
    const s = Math.floor((end - n) / 1000), p = x => String(x).padStart(2, '0');
    $('#countdown').textContent = `${p(Math.floor(s / 3600))}:${p(Math.floor(s % 3600 / 60))}:${p(s % 60)}`;
  }, 1000);

  /* Web API #2: live Gujrat weather (Open-Meteo, no key needed) */
  fetch('https://api.open-meteo.com/v1/forecast?latitude=32.57&longitude=74.08&current_weather=true')
    .then(r => r.json()).then(d => {
      const t = Math.round(d.current_weather.temperature);
      $('#weather').textContent = `Gujrat now: ${t}°C ${t >= 30 ? '· Hot day, grab a cold drink 🥤' : '· Perfect weather for hot pizza 🍕'}`;
    }).catch(() => $('#weather').textContent = 'Fresh food, all day in Gujrat');
}

/* ---------- About page: animated progress bars ---------- */
if (document.body.dataset.page === 'about') {
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { $$('.bar i').forEach(i => i.style.width = i.dataset.w + '%'); io.disconnect(); } }));
  io.observe($('.stats'));
}

/* ---------- Contact page: form validation ---------- */
if (document.body.dataset.page === 'contact') {
  $('#contactForm').onsubmit = e => {
    e.preventDefault(); const f = e.target;
    const ok = [
      setErr(f.name, f.name.value.trim().length < 3 ? 'Enter your name' : ''),
      setErr(f.email, emailRe.test(f.email.value.trim()) ? '' : 'Enter a valid email'),
      setErr(f.phone, /^03\d{2}-?\d{7}$/.test(f.phone.value.trim()) ? '' : 'Use format 03XX-XXXXXXX'),
      setErr(f.message, f.message.value.trim().length < 10 ? 'Write at least 10 characters' : '')
    ].every(Boolean);
    if (!ok) return;
    const msgs = db.get('pm_messages', []);
    msgs.push({ name: f.name.value, email: f.email.value, phone: f.phone.value, message: f.message.value, date: new Date().toISOString() });
    db.set('pm_messages', msgs); f.reset();
    const o = $('#contactOk'); o.hidden = false; o.textContent = '✅ Thank you! Ayesha Yaqoob and the team will reply soon.';
  };
}

// Load menu from MongoDB API
async function loadMenuFromDB() {
    try {
        const response = await fetch("http://localhost:3000/api/menu");
        const menuItems = await response.json();

        console.log("Menu loaded from MongoDB:", menuItems);
    } catch (error) {
        console.error("Menu loading error:", error);
    }
}

loadMenuFromDB();
// WhatsApp Order - PizzaMart
function placeOrderOnWhatsApp() {
  let myCart = db.get('pm_cart', []);
  if (!Array.isArray(myCart)) myCart = Object.values(myCart);
  if (!myCart || myCart.length === 0) {
    alert('Cart khaali hai! Pehle kuch add karo.');
    return;
  }
  let name = prompt('Apna Naam likhen:');
  let address = prompt('Apna Address likhen:');
  let phone = prompt('Apna Mobile Number likhen:');
  if (!name || !address) {
    alert('Naam aur Address zaroori hai!');
    return;
  }
  let message = `*NEW ORDER - PizzaMart*%0A%0A`;
  message += `*Name:* ${name}%0A`;
  message += `*Phone:* ${phone}%0A`;
  message += `*Address:* ${address}%0A%0A`;
  let total = 0;
  myCart.forEach(item => {
    let itemName = item.name || item.title || item.id || 'Item';
    let itemPrice = item.price || 0;
    let itemQty = item.qty || item.quantity || 1;
    message += `- ${itemName} x ${itemQty} = Rs ${itemPrice * itemQty}%0A`;
    total += itemPrice * itemQty;
  });
  message += `%0A*Total: Rs ${total}*`;
  let ownerNumber = "923279545860";
  let url = `https://wa.me/${ownerNumber}?text=${message}`;
  window.open(url, '_blank');
  db.set('pm_cart', []);
  alert('Order WhatsApp par bhej diya gaya!');
}