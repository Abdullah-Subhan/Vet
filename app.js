/* ============================================================
   app.js — Shared utilities: auth, appointments, nav, toast
   ============================================================ */

// ── Keys ──────────────────────────────────────────────────────
const KEYS = {
  users:        'vc_users',
  session:      'vc_session',
  appointments: 'vc_appointments',
};

// ── Users ─────────────────────────────────────────────────────
function getUsers() {
  return JSON.parse(localStorage.getItem(KEYS.users) || '[]');
}
function saveUsers(users) {
  localStorage.setItem(KEYS.users, JSON.stringify(users));
}

// ── Session ───────────────────────────────────────────────────
function getSession() {
  return JSON.parse(localStorage.getItem(KEYS.session) || 'null');
}
function setSession(user) {
  localStorage.setItem(KEYS.session, JSON.stringify(user));
}
function clearSession() {
  localStorage.removeItem(KEYS.session);
}
function isLoggedIn() {
  return getSession() !== null;
}

// ── Sign Up ───────────────────────────────────────────────────
function signUp(name, email, password) {
  const users = getUsers();
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
    return { ok: false, error: 'An account with this email already exists.' };
  }
  const user = { id: Date.now().toString(), name, email, password };
  users.push(user);
  saveUsers(users);
  setSession({ id: user.id, name, email });
  return { ok: true };
}

// ── Log In ────────────────────────────────────────────────────
function logIn(email, password) {
  const users = getUsers();
  const user = users.find(u =>
    u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );
  if (!user) return { ok: false, error: 'Invalid email or password.' };
  setSession({ id: user.id, name: user.name, email: user.email });
  return { ok: true };
}

// ── Appointments ──────────────────────────────────────────────
function getAppointments() {
  return JSON.parse(localStorage.getItem(KEYS.appointments) || '[]');
}
function saveAppointments(appts) {
  localStorage.setItem(KEYS.appointments, JSON.stringify(appts));
}

/** Returns true if date+time+vet combo is already booked */
function isSlotTaken(date, time, vet) {
  const appts = getAppointments();
  return appts.some(a => a.date === date && a.time === time && a.vet === vet);
}

/** Book a slot. Returns {ok, error?} */
function bookSlot(date, time, vet, animal, petName) {
  const session = getSession();
  if (!session) return { ok: false, error: 'Not logged in.' };
  if (isSlotTaken(date, time, vet)) return { ok: false, error: 'Slot just became unavailable.' };
  const appts = getAppointments();
  appts.push({
    id: Date.now().toString(),
    userId: session.id,
    userName: session.name,
    date, time, vet, animal, petName,
    bookedAt: new Date().toISOString(),
  });
  saveAppointments(appts);
  return { ok: true };
}

/** Get appointments for logged-in user */
function getMyAppointments() {
  const session = getSession();
  if (!session) return [];
  return getAppointments().filter(a => a.userId === session.id);
}

/** Cancel an appointment by id */
function cancelAppointment(id) {
  const appts = getAppointments().filter(a => a.id !== id);
  saveAppointments(appts);
}

// ── Vet mapping ───────────────────────────────────────────────
const VET_MAP = {
  mammal:     ['Sam Altman', 'Jeffrey'],
  amphibian:  ['Elon'],
  fish:       ['Elon'],
  reptile:    ['Bill'],
  bird:       ['Mark'],
};

function getVetsForAnimal(animal) {
  return VET_MAP[animal] || [];
}

// ── Time slots ────────────────────────────────────────────────
function generateTimeSlots() {
  const slots = [];
  for (let h = 10; h < 20; h++) {
    const start = h <= 12 ? `${h}:00 ${h < 12 ? 'AM' : 'PM'}` : `${h - 12}:00 PM`;
    const end   = (h+1) <= 12 ? `${h+1}:00 ${h+1 < 12 ? 'AM' : 'PM'}` : `${h+1 === 12 ? 12 : h+1-12}:00 ${h+1 <= 12 ? 'AM':'PM'}`;
    // simpler formatting
    const fmt = (hour) => {
      if (hour === 12) return '12:00 PM';
      if (hour < 12)  return `${hour}:00 AM`;
      return `${hour - 12}:00 PM`;
    };
    slots.push({ value: `${h}:00`, label: `${fmt(h)} – ${fmt(h+1)}` });
  }
  return slots;
}
const TIME_SLOTS = generateTimeSlots();

// ── Toast ─────────────────────────────────────────────────────
let toastTimer;
function showToast(message, type = 'info') {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.className = `show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.classList.remove('show'); }, 3200);
}

// ── Nav ───────────────────────────────────────────────────────
function buildNav(activePage) {
  const session = getSession();
  const pages = [
    { href: 'index.html',        label: 'Home' },
    { href: 'appointments.html', label: 'Book Appointment' },
    { href: 'about.html',        label: 'About Us' },
    { href: 'contact.html',      label: 'Contact' },
    { href: 'location.html',     label: 'Location' },
  ];

  const linksHtml = pages.map(p =>
    `<a href="${p.href}" class="${p.href === activePage ? 'active' : ''}">${p.label}</a>`
  ).join('');

  const authHtml = session
    ? `<span class="nav__user">Hello, <span>${session.name.split(' ')[0]}</span></span>
       <button class="btn btn-secondary btn-sm" onclick="handleLogout()">Log Out</button>`
    : `<a href="login.html" class="btn btn-secondary btn-sm">Log In</a>
       <a href="login.html?tab=signup" class="btn btn-primary btn-sm">Sign Up</a>`;

  return `
  <nav class="nav">
    <a href="index.html" class="nav__logo">
      <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="16" cy="16" r="14" fill="url(#ng)"/>
        <path d="M10 16c0-3.3 2.7-6 6-6s6 2.7 6 6-2.7 6-6 6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
        <circle cx="13" cy="13" r="1.5" fill="#fff"/>
        <circle cx="19" cy="13" r="1.5" fill="#fff"/>
        <path d="M13.5 19.5c.7.7 1.8 1 2.5 1s1.8-.3 2.5-1" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
        <defs>
          <linearGradient id="ng" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
            <stop stop-color="#4f9cf9"/>
            <stop offset="1" stop-color="#7b61ff"/>
          </linearGradient>
        </defs>
      </svg>
      VetCare Clinic
    </a>
    <div class="nav__links">${linksHtml}</div>
    <div class="nav__actions">${authHtml}</div>
  </nav>`;
}

function handleLogout() {
  clearSession();
  showToast('Logged out successfully.', 'info');
  setTimeout(() => { window.location.href = 'index.html'; }, 800);
}

function injectNav(activePage) {
  const placeholder = document.getElementById('nav-placeholder');
  if (placeholder) placeholder.outerHTML = buildNav(activePage);
}

// ── Date helpers ──────────────────────────────────────────────
/** Returns false if Sunday=0 maps to... wait — clinic is open Sun-Fri (closed Sat only) */
function isClinicDay(date) {
  const d = new Date(date + 'T00:00:00');
  // Closed on Saturday (6), open Sun(0)–Fri(5)
  return d.getDay() !== 6;
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

// Min date for picker = today
function getMinDate() {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const d = String(today.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
