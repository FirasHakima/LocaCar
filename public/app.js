const header = document.querySelector('#site-header');
const app = document.querySelector('#app');
const footer = document.querySelector('#site-footer');
const modalRoot = document.querySelector('#modal-root');
const toastRegion = document.querySelector('#toast-region');

const state = {
  user: null,
  accessToken: null,
  page: 'home',
  loading: false,
  modal: null,
  vehicles: [],
  reservations: [],
  reservationTotal: 0,
  customers: [],
  agencies: [],
  stats: null,
  profileMissing: false,
  filters: { search: '', category: '', maxPrice: '' },
};

const categories = {
  ECONOMY: 'Economy',
  COMPACT: 'Compact',
  SUV: 'SUV',
  LUXURY: 'Luxury',
};

const vehiclePhotos = {
  'renault clio': '/images/cars/renault-clio.jpg',
  'peugeot 208': '/images/cars/peugeot-208.jpg',
  'bmw x3': '/images/cars/bmw-x3.jpg',
};

class ApiError extends Error {
  constructor(message, code, status) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function money(value) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function dateValue(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function dateLabel(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

function categoryName(value) {
  return categories[value] || 'Vehicle';
}

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase() || 'L';
}

async function refreshAccessToken() {
  let response;
  try {
    response = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'same-origin',
    });
  } catch {
    throw new Error('Could not reconnect to LocaCar. Check that the server is running.');
  }
  const payload = await response.json().catch(() => null);
  if (response.status === 401) {
    state.accessToken = null;
    state.user = null;
    localStorage.removeItem('locacar-session');
    return false;
  }
  if (!response.ok || !payload?.accessToken) {
    throw new Error(payload?.error?.message || 'Could not restore your session.');
  }
  state.accessToken = payload.accessToken;
  return true;
}

async function api(path, options = {}, canRefresh = true) {
  const { method = 'GET', body, auth = true, allowRefresh = true } = options;
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && state.accessToken) headers.Authorization = `Bearer ${state.accessToken}`;

  let response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
    });
  } catch {
    throw new Error('The server could not be reached. Check that the API and XAMPP MySQL are running.');
  }

  const payload = response.status === 204 ? null : await response.json().catch(() => null);
  if (response.status === 401 && canRefresh && allowRefresh && state.accessToken &&
      !['/api/auth/login', '/api/auth/register', '/api/auth/refresh'].includes(path)) {
    if (await refreshAccessToken()) return api(path, options, false);
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message || `Request failed (${response.status}).`,
      payload?.error?.code,
      response.status,
    );
  }
  return payload;
}

function setSession(session) {
  state.accessToken = session.accessToken;
  state.user = session.user;
  state.profileMissing = false;
  localStorage.setItem('locacar-session', 'active');
}

function clearSession() {
  state.accessToken = null;
  state.user = null;
  localStorage.removeItem('locacar-session');
  state.page = 'home';
  state.vehicles = [];
  state.reservations = [];
  state.customers = [];
  state.agencies = [];
  state.stats = null;
  state.profileMissing = false;
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast${type === 'error' ? ' toast-error' : ''}`;
  toast.textContent = message;
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 4200);
}

function icon(name) {
  const paths = {
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    key: '<circle cx="8" cy="15" r="5"/><path d="m11.5 11.5 9-9M17 6l2 2M14 9l2 2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    car: '<path d="m5 11 1.5-4A3 3 0 0 1 9.3 5h5.4a3 3 0 0 1 2.8 2l1.5 4M3 11h18v8H3z"/><path d="M6 19v2m12-2v2M6 15h.01M18 15h.01"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    chart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-5 5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m18 6-12 12M6 6l12 12"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  };
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.car}</svg>`;
}

function carDrawing(className = '') {
  return `<svg class="${className}" viewBox="0 0 560 235" fill="none" aria-hidden="true">
    <ellipse cx="288" cy="198" rx="202" ry="15" fill="#10271F" opacity=".16"/>
    <path class="car-body" d="M75 143c8-2 17-11 23-25l23-46c8-16 21-24 43-26l144-11c25-2 46 7 63 26l39 44 43 12c12 3 20 12 20 25v24H73v-12c0-6 0-9 2-11Z"/>
    <path class="car-glass" d="m140 76 25 42 116-1-2-53-71 6c-36 3-52 3-68 6Zm158-13 2 54 94-1-35-39c-13-14-26-18-45-17l-16 3Z"/>
    <path class="car-detail" d="M89 143h22c6 0 12-4 16-10l13-18h264l17 20c4 5 10 8 16 8h19v10H80v-2c0-4 3-7 9-8Z"/>
    <path d="M155 130h55m48 0h38" stroke="#E8F0DE" stroke-width="4" stroke-linecap="round" opacity=".78"/>
    <path d="M431 137h29c6 0 10 4 10 9v7h-36l-3-16Z" fill="#F6D08C"/>
    <path d="M82 137h24l-4 16H76v-7c0-5 2-8 6-9Z" fill="#E9A073"/>
    <circle class="car-wheel" cx="174" cy="169" r="34"/>
    <circle class="car-rim" cx="174" cy="169" r="19"/>
    <circle class="car-wheel" cx="395" cy="169" r="34"/>
    <circle class="car-rim" cx="395" cy="169" r="19"/>
    <circle cx="174" cy="169" r="7" fill="#66796D"/>
    <circle cx="395" cy="169" r="7" fill="#66796D"/>
    <path d="M174 151v36m-18-18h36m185-18v36m-18-18h36" stroke="#7D8D81" stroke-width="2" opacity=".8"/>
  </svg>`;
}

function vehicleVisual(vehicle = {}) {
  const category = String(vehicle.category || 'ECONOMY').toLowerCase();
  const name = categoryName(vehicle.category);
  const photoKey = `${vehicle.brand || ''} ${vehicle.model || ''}`.trim().toLowerCase();
  const photo = vehiclePhotos[photoKey];
  const image = photo
    ? `<img class="vehicle-photo" src="${photo}" alt="${escapeHtml(`${vehicle.brand} ${vehicle.model}`)}" loading="lazy" decoding="async">`
    : carDrawing('vehicle-art');
  return `<div class="vehicle-scene art-${escapeHtml(category)}${photo ? ' has-photo' : ''}">
    <span class="scene-category">${escapeHtml(name)}</span>
    <span class="scene-year">${escapeHtml(vehicle.year || '')}</span>
    ${image}
  </div>`;
}

function renderHeader() {
  const logo = `<a class="brand" href="/" data-action="home" aria-label="LocaCar home">
    <span class="brand-mark"><svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M6 22h3l3-7c1-2 2-3 5-3h7c3 0 4 1 5 3l3 7h2c1 0 2 1 2 2v4h-4a5 5 0 0 1-9 0h-6a5 5 0 0 1-9 0H5v-4c0-1 0-2 1-2Zm8-7-2 6h18l-3-6c-1-1-2-2-4-2h-6c-1 0-2 1-3 2Zm1 15a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm15 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" fill="#EAF294"/></svg></span>
    <span>locacar<small>move a little freer</small></span>
  </a>`;

  if (!state.user) {
    header.innerHTML = `<div class="topbar">${logo}
      <nav class="main-nav" aria-label="Main navigation">
        <a class="nav-link" href="#why-locacar">Why LocaCar</a>
        <a class="nav-link" href="#demo-access">Demo access</a>
      </nav>
      <div class="account-actions">
        <button class="button button-quiet" data-action="show-auth" data-mode="login">Sign in</button>
        <button class="button" data-action="show-auth" data-mode="register">Create account ${icon('arrow')}</button>
      </div>
    </div>`;
    return;
  }

  const isAdmin = state.user.role === 'ADMIN';
  const links = state.user.role === 'CLIENT'
    ? [['fleet', 'Explore cars'], ['bookings', 'My bookings']]
    : [['dashboard', 'Overview'], ['fleet', 'Fleet'], ['bookings', 'Reservations'], ['customers', 'Customers'], ...(isAdmin ? [['agencies', 'Agencies']] : [])];

  header.innerHTML = `<div class="topbar">${logo}
    <nav class="main-nav" aria-label="Main navigation">
      ${links.map(([page, label]) => `<button class="nav-link${state.page === page ? ' active' : ''}" data-page="${page}">${escapeHtml(label)}</button>`).join('')}
    </nav>
    <div class="account-actions">
      <div class="account-chip">
        <span class="avatar">${escapeHtml(initials(state.user.name))}</span>
        <span><span class="account-name">${escapeHtml(state.user.name)}</span><span class="account-role">${escapeHtml(state.user.role)}</span></span>
      </div>
      <button class="button button-secondary button-small" data-action="logout">Sign out</button>
    </div>
  </div>`;
}

function renderFooter() {
  footer.innerHTML = `<div class="site-footer">
    <span>© ${new Date().getFullYear()} LocaCar · Thoughtful car rental, made simple.</span>
    <a href="/api-docs" target="_blank" rel="noreferrer">API documentation ${icon('arrow')}</a>
  </div>`;
}

function renderLanding() {
  return `<div class="landing page-width">
    <section class="hero">
      <div class="hero-copy">
        <span class="eyebrow"><span class="eyebrow-dot"></span> A better way to get there</span>
        <h1>Take the <em>scenic</em> route.</h1>
        <p>Find the right car for the plans you already have. Clear prices, trusted local agencies, and a smoother start to every trip.</p>
        <div class="hero-actions">
          <button class="button button-light" data-action="show-auth" data-mode="login">Explore the fleet ${icon('arrow')}</button>
          <a class="button button-on-dark" href="#why-locacar">How it works</a>
        </div>
        <div class="hero-note">
          <span class="avatar-stack"><span>L</span><span>M</span><span>A</span></span>
          <span>Local cars. More room for the good part.</span>
        </div>
      </div>
      <div class="hero-visual">
        <div class="hero-orbit"></div>
        ${carDrawing('hero-car')}
        <div class="hero-tag"><span class="hero-tag-icon">${icon('pin')}</span><span><strong>Made for your next escape</strong><small>Pick a car. Set your dates. Go.</small></span></div>
      </div>
    </section>

    <section class="trust-strip" aria-label="LocaCar benefits">
      <div class="trust-item"><span class="trust-icon">${icon('shield')}</span> Clear, upfront pricing</div>
      <div class="trust-item"><span class="trust-icon">${icon('key')}</span> Easy booking management</div>
      <div class="trust-item"><span class="trust-icon">${icon('clock')}</span> Local support when you need it</div>
    </section>

    <section class="section-block" id="why-locacar">
      <div class="section-heading">
        <div><span class="eyebrow">The LocaCar difference</span><h2>More trip. Less to figure out.</h2></div>
        <p>From a quick city run to a long weekend away, the details stay simple from the first search to the final return.</p>
      </div>
      <div class="feature-grid">
        <article class="feature-card"><span class="trust-icon">${icon('search')}</span><h3>Find your fit</h3><p>Browse a curated fleet and filter by the things that matter: category, price, and availability.</p></article>
        <article class="feature-card"><span class="trust-icon">${icon('calendar')}</span><h3>Book with confidence</h3><p>Choose your dates, see a clear estimate, and keep every reservation in one place.</p></article>
        <article class="feature-card"><span class="trust-icon">${icon('pin')}</span><h3>Pick up nearby</h3><p>See agency details with each vehicle so you know where your next journey begins.</p></article>
      </div>
    </section>

    <section class="demo-bar" id="demo-access">
      <p><strong>Ready to take a look?</strong> Sign in with a demo account to explore the live fleet and booking tools.</p>
      <button class="button" data-action="show-auth" data-mode="login">Open demo sign in ${icon('arrow')}</button>
    </section>
  </div>`;
}

function renderLoading() {
  return `<div class="page-width main-content">
    <div class="skeleton skeleton-title" aria-hidden="true"></div>
    <div class="loading-page"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>
  </div>`;
}

function renderPageHeading(eyebrow, title, description, action = '') {
  return `<div class="page-heading"><div><span class="eyebrow">${escapeHtml(eyebrow)}</span><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></div>${action}</div>`;
}

function filteredVehicles() {
  const search = state.filters.search.trim().toLowerCase();
  const category = state.filters.category;
  const maxPrice = Number(state.filters.maxPrice) || Infinity;
  return state.vehicles.filter((vehicle) => {
    const searchable = `${vehicle.brand} ${vehicle.model} ${vehicle.category} ${vehicle.agency?.city || ''}`.toLowerCase();
    return (!search || searchable.includes(search)) &&
      (!category || vehicle.category === category) &&
      Number(vehicle.dailyPrice) <= maxPrice;
  });
}

function renderVehicleCard(vehicle, management = false) {
  const title = `${vehicle.brand} ${vehicle.model}`;
  const city = vehicle.agency?.city || 'Agency location';
  const bookButton = management
    ? `<div class="vehicle-actions">
        <button class="button button-secondary button-small" data-action="edit-vehicle" data-id="${vehicle.id}">Edit</button>
        ${state.user.role === 'ADMIN' ? `<button class="button button-danger button-small" data-action="delete-vehicle" data-id="${vehicle.id}">Delete</button>` : ''}
      </div>`
    : `<button class="button button-small" data-action="book" data-id="${vehicle.id}" ${vehicle.isAvailable ? '' : 'disabled'}>${vehicle.isAvailable ? 'Book this car' : 'Unavailable'} ${icon('arrow')}</button>`;

  return `<article class="vehicle-card">
    ${vehicleVisual(vehicle)}
    <div class="vehicle-info">
      <div class="vehicle-name-row">
        <div><h2 class="vehicle-name">${escapeHtml(title)}</h2><p class="vehicle-subtitle">${escapeHtml(categoryName(vehicle.category))} · ${escapeHtml(vehicle.year)}</p></div>
        ${management ? `<span class="status-pill${vehicle.isAvailable ? '' : ' status-cancelled'}">${vehicle.isAvailable ? 'Available' : 'Unavailable'}</span>` : ''}
      </div>
      <div class="vehicle-location"><span>${icon('pin')}</span>${escapeHtml(city)}${vehicle.agency?.name ? ` · ${escapeHtml(vehicle.agency.name)}` : ''}</div>
      <div class="vehicle-card-bottom">
        <div><strong class="price-value">${money(vehicle.dailyPrice)}</strong><span class="price-unit"> / day</span></div>
        ${bookButton}
      </div>
    </div>
  </article>`;
}

function renderFleet() {
  const management = state.user.role !== 'CLIENT';
  const visibleVehicles = filteredVehicles();
  const heading = renderPageHeading(
    management ? 'Manage your inventory' : 'Find your next ride',
    management ? 'The fleet' : 'Cars for the way ahead',
    management ? 'Keep the fleet current and ready for every booking.' : 'Thoughtful picks, clear daily rates, and a local agency to get you going.',
    management ? `<button class="button" data-action="new-vehicle">${icon('plus')} Add a vehicle</button>` : '',
  );
  return `<div class="page-width main-content">
    ${heading}
    <form class="filter-panel" id="filter-form">
      <div class="field filter-search"><label for="filter-search">Search</label><input id="filter-search" name="search" value="${escapeHtml(state.filters.search)}" placeholder="Try Renault, SUV, Paris..." autocomplete="off"></div>
      <div class="field"><label for="filter-category">Category</label><select id="filter-category" name="category"><option value="">All categories</option>${Object.entries(categories).map(([key, label]) => `<option value="${key}"${state.filters.category === key ? ' selected' : ''}>${label}</option>`).join('')}</select></div>
      <div class="field"><label for="filter-price">Max. daily price</label><input id="filter-price" name="maxPrice" type="number" min="1" step="1" value="${escapeHtml(state.filters.maxPrice)}" placeholder="Any price"></div>
      <div class="filter-actions"><button class="button" type="submit">${icon('search')} Search</button><button class="button button-secondary" type="reset" data-action="reset-filters">Reset</button></div>
    </form>
    <div class="results-meta"><span><strong>${visibleVehicles.length}</strong> ${visibleVehicles.length === 1 ? 'vehicle' : 'vehicles'} found</span><span>${management ? 'Inventory view' : 'All prices are per day'}</span></div>
    ${visibleVehicles.length
      ? `<div class="vehicle-grid">${visibleVehicles.map((vehicle) => renderVehicleCard(vehicle, management)).join('')}</div>`
      : `<div class="empty-state"><span class="empty-icon">${icon('car')}</span><h2>No cars match those filters</h2><p>Try a different search or clear the filters to see the full fleet.</p><button class="button button-secondary" data-action="reset-filters">Clear filters</button></div>`}
  </div>`;
}

function statusClass(status) {
  return `status-${String(status || '').toLowerCase()}`;
}

function renderReservationCard(reservation) {
  const vehicle = reservation.vehicle || {};
  const customer = reservation.customer || {};
  const staff = state.user.role !== 'CLIENT';
  const title = `${vehicle.brand || 'Vehicle'} ${vehicle.model || ''}`.trim();
  const status = reservation.status || 'PENDING';
  const actions = [];
  if (['PENDING', 'CONFIRMED'].includes(status)) {
    if (staff && status === 'PENDING') actions.push(`<button class="button button-small" data-action="reservation-action" data-operation="confirm" data-id="${reservation.id}">Confirm</button>`);
    if (staff && status === 'CONFIRMED') actions.push(`<button class="button button-small" data-action="reservation-action" data-operation="complete" data-id="${reservation.id}">Complete</button>`);
    actions.push(`<button class="button button-secondary button-small" data-action="reservation-action" data-operation="cancel" data-id="${reservation.id}">Cancel</button>`);
  }
  return `<article class="booking-card">
    ${vehicleVisual(vehicle)}
    <div class="booking-details">
      <h3>${escapeHtml(title)}</h3>
      <p>Reservation #LC-${String(reservation.id).padStart(4, '0')}${staff && customer.firstName ? ` · ${escapeHtml(`${customer.firstName} ${customer.lastName || ''}`)}` : ''}</p>
      <div class="booking-meta"><span>${icon('calendar')} ${dateLabel(reservation.startDate)} — ${dateLabel(reservation.endDate)}</span><span>${escapeHtml(vehicle.licensePlate || '')}</span></div>
      <div class="booking-total">${money(reservation.totalPrice)}</div>
    </div>
    <div class="booking-actions"><span class="status-pill ${statusClass(status)}">${escapeHtml(status)}</span>${actions.join('')}</div>
  </article>`;
}

function renderBookings() {
  const staff = state.user.role !== 'CLIENT';
  const title = staff ? 'Reservations' : 'Your journeys';
  const heading = renderPageHeading(
    staff ? 'Keep every trip moving' : 'Your LocaCar account',
    title,
    staff ? 'Review incoming requests and keep each reservation up to date.' : 'All your plans, pickup dates, and booking statuses in one place.',
  );

  if (state.profileMissing && !staff) {
    return `<div class="page-width main-content">${heading}
      <div class="empty-state"><span class="empty-icon">${icon('users')}</span><h2>Add your driver details</h2><p>Before you book or view reservations, we need a few details for your driver profile.</p><button class="button" data-action="complete-profile">Complete profile ${icon('arrow')}</button></div>
    </div>`;
  }
  return `<div class="page-width main-content">${heading}
    <div class="results-meta"><span><strong>${state.reservationTotal}</strong> ${state.reservationTotal === 1 ? 'reservation' : 'reservations'}</span><span>Most recent first</span></div>
    ${state.reservations.length
      ? `<div class="booking-list">${state.reservations.map(renderReservationCard).join('')}</div>`
      : `<div class="empty-state"><span class="empty-icon">${icon('calendar')}</span><h2>No reservations yet</h2><p>${staff ? 'New customer requests will appear here.' : 'When you find a car for your next trip, your booking will show up here.'}</p>${staff ? '' : '<button class="button" data-page="fleet">Explore the fleet</button>'}</div>`}
  </div>`;
}

function renderMetric(label, value, note, iconName) {
  return `<article class="metric-card"><div class="metric-label">${icon(iconName)} ${escapeHtml(label)}</div><div class="metric-value">${escapeHtml(value)}</div><div class="metric-note">${escapeHtml(note)}</div></article>`;
}

function renderDashboard() {
  const isAdmin = state.user.role === 'ADMIN';
  const stats = state.stats || {};
  const pending = state.reservations.filter((item) => item.status === 'PENDING').length;
  const active = state.reservations.filter((item) => item.status === 'CONFIRMED').length;
  const metricCards = isAdmin
    ? [
      renderMetric('Total vehicles', stats.vehiclesTotal ?? 0, `${stats.vehiclesAvailable ?? 0} currently available`, 'car'),
      renderMetric('Customers', stats.customers ?? 0, 'Registered driver profiles', 'users'),
      renderMetric('Reservations', stats.reservations ?? 0, `${pending} awaiting review`, 'calendar'),
      renderMetric('On the road', stats.reservationsInProgress ?? 0, 'Confirmed and active today', 'chart'),
    ]
    : [
      renderMetric('Vehicles', state.vehicles.length, 'In the current fleet', 'car'),
      renderMetric('Reservations', state.reservationTotal, 'Across all statuses', 'calendar'),
      renderMetric('Needs review', pending, 'Pending customer requests', 'clock'),
      renderMetric('Confirmed', active, 'Ready for pickup or in progress', 'shield'),
    ];
  const recent = state.reservations.slice(0, 5);
  return `<div class="page-width main-content">
    ${renderPageHeading('Good to see you', `Welcome, ${state.user.name.split(' ')[0]}`, 'Here is the latest from your LocaCar operation.')}
    <div class="metric-grid">${metricCards.join('')}</div>
    <div class="dashboard-panels">
      <section class="panel">
        <div class="panel-heading"><div><h2>Recent reservations</h2><p>The latest customer activity</p></div><button class="button button-quiet button-small" data-page="bookings">View all ${icon('arrow')}</button></div>
        ${recent.length ? recent.map((reservation) => `<div class="mini-reservation">
          <span><strong>${escapeHtml(`${reservation.vehicle?.brand || ''} ${reservation.vehicle?.model || 'Vehicle'}`)}</strong><small>${escapeHtml(`${reservation.customer?.firstName || ''} ${reservation.customer?.lastName || ''}`)} · ${dateLabel(reservation.startDate)}</small></span>
          <span class="status-pill ${statusClass(reservation.status)}">${escapeHtml(reservation.status)}</span>
          <strong>${money(reservation.totalPrice)}</strong>
        </div>`).join('') : `<div class="empty-state"><h2>No bookings yet</h2><p>New reservations will appear here.</p></div>`}
      </section>
      <aside class="dashboard-callout">
        <div><span class="eyebrow">${isAdmin ? 'Administrator tools' : 'Operations desk'}</span><h3>${isAdmin ? 'Everything in one place.' : 'Stay ahead of every pickup.'}</h3><p>${isAdmin ? 'Keep your fleet and locations current, and see the shape of your business at a glance.' : 'Review requests and keep your vehicle list ready for the next customer.'}</p></div>
        <div class="hero-actions">
          <button class="button button-light button-small" data-page="fleet">Manage fleet ${icon('arrow')}</button>
          ${isAdmin ? '<button class="button button-on-dark button-small" data-page="agencies">Locations</button>' : ''}
        </div>
      </aside>
    </div>
  </div>`;
}

function renderCustomers() {
  const rows = state.customers.map((customer) => `<tr>
    <td><strong>${escapeHtml(`${customer.firstName} ${customer.lastName}`)}</strong></td>
    <td>${escapeHtml(customer.email)}</td>
    <td>${escapeHtml(customer.phone)}</td>
    <td>${escapeHtml(customer.driverLicenseNumber)}</td>
    <td><div class="table-actions"><button class="button button-secondary button-small" data-action="edit-customer" data-id="${customer.id}">Edit</button>${state.user.role === 'ADMIN' ? `<button class="button button-danger button-small" data-action="delete-customer" data-id="${customer.id}">Delete</button>` : ''}</div></td>
  </tr>`).join('');
  return `<div class="page-width main-content">
    ${renderPageHeading('Customer directory', 'Drivers', 'Keep customer contact and license details accurate.')}
    ${state.customers.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Driver licence</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="empty-state"><span class="empty-icon">${icon('users')}</span><h2>No customers to show</h2><p>Customer profiles will appear here after registration.</p></div>`}
  </div>`;
}

function renderAgencies() {
  const rows = state.agencies.map((agency) => `<tr>
    <td><strong>${escapeHtml(agency.name)}</strong></td>
    <td>${escapeHtml(agency.city)}</td>
    <td>${escapeHtml(agency.address)}</td>
    <td>${escapeHtml(agency.phone)}</td>
    <td>${escapeHtml(agency.email)}</td>
    <td><div class="table-actions"><button class="button button-secondary button-small" data-action="edit-agency" data-id="${agency.id}">Edit</button><button class="button button-danger button-small" data-action="delete-agency" data-id="${agency.id}">Delete</button></div></td>
  </tr>`).join('');
  return `<div class="page-width main-content">
    ${renderPageHeading('Locations', 'Rental agencies', 'Manage the pickup locations shown alongside each car.', `<button class="button" data-action="new-agency">${icon('plus')} Add an agency</button>`)}
    ${state.agencies.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Agency</th><th>City</th><th>Address</th><th>Phone</th><th>Email</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="empty-state"><span class="empty-icon">${icon('pin')}</span><h2>No agencies found</h2><p>Add an agency before adding vehicles to the fleet.</p><button class="button" data-action="new-agency">Add an agency</button></div>`}
  </div>`;
}

function renderMain() {
  if (!state.user) return renderLanding();
  if (state.loading) return renderLoading();
  switch (state.page) {
    case 'fleet': return renderFleet();
    case 'bookings': return renderBookings();
    case 'dashboard': return renderDashboard();
    case 'customers': return renderCustomers();
    case 'agencies': return renderAgencies();
    default: return renderFleet();
  }
}

function render() {
  renderHeader();
  app.innerHTML = renderMain();
  renderFooter();
  renderModal();
}

async function loadFleet() {
  const query = state.user.role === 'CLIENT' ? '?available=true&limit=100' : '?limit=100';
  const result = await api(`/api/vehicles${query}`);
  state.vehicles = result.data || [];
}

async function loadBookings() {
  try {
    const result = await api('/api/reservations?limit=100');
    state.reservations = result.data || [];
    state.reservationTotal = result.pagination?.total ?? state.reservations.length;
    state.profileMissing = false;
  } catch (error) {
    if (error.code === 'CLIENT_PROFILE_REQUIRED' && state.user.role === 'CLIENT') {
      state.reservations = [];
      state.reservationTotal = 0;
      state.profileMissing = true;
      return;
    }
    throw error;
  }
}

async function loadDashboard() {
  const [reservationResult, vehicleResult] = await Promise.all([
    api('/api/reservations?limit=100'),
    api('/api/vehicles?limit=100'),
  ]);
  state.reservations = reservationResult.data || [];
  state.reservationTotal = reservationResult.pagination?.total ?? state.reservations.length;
  state.vehicles = vehicleResult.data || [];
  if (state.user.role === 'ADMIN') state.stats = await api('/api/statistics/general');
}

async function loadCustomers() {
  const result = await api('/api/customers?limit=100');
  state.customers = result.data || [];
}

async function loadAgencies() {
  const result = await api('/api/agencies?limit=100');
  state.agencies = result.data || [];
}

async function navigateTo(page) {
  if (!state.user) {
    openAuth('login');
    return;
  }
  if (page === 'agencies' && state.user.role !== 'ADMIN') page = 'dashboard';
  if (page === 'customers' && state.user.role === 'CLIENT') page = 'fleet';
  state.page = page;
  state.loading = true;
  render();
  try {
    if (page === 'fleet') await loadFleet();
    if (page === 'bookings') await loadBookings();
    if (page === 'dashboard') await loadDashboard();
    if (page === 'customers') await loadCustomers();
    if (page === 'agencies') await loadAgencies();
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    state.loading = false;
    render();
  }
}

function openAuth(mode = 'login') {
  state.modal = { type: 'auth', mode };
  renderModal();
}

function closeModal() {
  state.modal = null;
  renderModal();
}

function modalFrame(title, description, content, wide = false) {
  return `<div class="modal-backdrop" data-action="close-modal">
    <section class="modal${wide ? ' modal-wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-top"><div><span class="eyebrow">LocaCar</span><h2 id="modal-title">${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></div><button class="icon-button" data-action="close-modal" aria-label="Close dialog">${icon('close')}</button></div>
      ${content}
    </section>
  </div>`;
}

function renderAuthModal() {
  const mode = state.modal.mode || 'login';
  if (mode === 'register') {
    return modalFrame('Create your account', 'Set up your driver profile and you can book in a few steps.', `
      <form class="modal-form" id="register-form">
        <div class="form-grid">
          <div class="field"><label for="register-first">First name</label><input id="register-first" name="firstName" required minlength="2" maxlength="80" autocomplete="given-name"></div>
          <div class="field"><label for="register-last">Last name</label><input id="register-last" name="lastName" required minlength="2" maxlength="80" autocomplete="family-name"></div>
          <div class="field form-span"><label for="register-email">Email</label><input id="register-email" name="email" type="email" required autocomplete="email"></div>
          <div class="field form-span"><label for="register-password">Password</label><input id="register-password" name="password" type="password" required minlength="8" autocomplete="new-password"></div>
          <div class="field"><label for="register-phone">Phone</label><input id="register-phone" name="phone" type="tel" required minlength="5" maxlength="30" autocomplete="tel"></div>
          <div class="field"><label for="register-license">Driver licence number</label><input id="register-license" name="driverLicenseNumber" required minlength="5" maxlength="60"></div>
        </div>
        <p class="role-note">Your driver details are used only to create your customer profile for reservations.</p>
        <p class="form-error" id="modal-error" role="alert"></p>
        <div class="form-footer"><p>Already have an account? <button class="nav-plain" type="button" data-action="show-auth" data-mode="login">Sign in</button></p><button class="button" type="submit">Create account ${icon('arrow')}</button></div>
      </form>`, true);
  }

  return modalFrame('Welcome back', 'Sign in to browse the live fleet and manage your reservations.', `
    <form class="modal-form" id="login-form">
      <div class="field"><label for="login-email">Email</label><input id="login-email" name="email" type="email" required autocomplete="username"></div>
      <div class="field"><label for="login-password">Password</label><input id="login-password" name="password" type="password" required autocomplete="current-password"></div>
      <p class="form-error" id="modal-error" role="alert"></p>
      <div class="form-footer"><p>New to LocaCar? <button class="nav-plain" type="button" data-action="show-auth" data-mode="register">Create account</button></p><button class="button" type="submit">Sign in ${icon('arrow')}</button></div>
    </form>
    <div class="demo-accounts"><span>Quick demo access</span>
      <button class="demo-account" type="button" data-action="demo-login" data-email="client@locacar.test" data-password="Client123!"><span><strong>Client</strong><small>Browse cars and make bookings</small></span><kbd>Try</kbd></button>
      <button class="demo-account" type="button" data-action="demo-login" data-email="agent@locacar.test" data-password="Agent123!"><span><strong>Agent</strong><small>Manage reservations and fleet</small></span><kbd>Try</kbd></button>
      <button class="demo-account" type="button" data-action="demo-login" data-email="admin@locacar.test" data-password="Admin123!"><span><strong>Admin</strong><small>View all management tools</small></span><kbd>Try</kbd></button>
    </div>`);
}

function profileFields(customer = {}) {
  const nameParts = (state.user?.name || '').split(/\s+/);
  return `<div class="form-grid">
    <div class="field"><label for="profile-first">First name</label><input id="profile-first" name="firstName" required minlength="2" maxlength="80" autocomplete="given-name" value="${escapeHtml(customer.firstName || nameParts[0] || '')}"></div>
    <div class="field"><label for="profile-last">Last name</label><input id="profile-last" name="lastName" required minlength="2" maxlength="80" autocomplete="family-name" value="${escapeHtml(customer.lastName || nameParts.slice(1).join(' ') || '')}"></div>
    <div class="field form-span"><label for="profile-email">Email</label><input id="profile-email" name="email" type="email" required autocomplete="email" value="${escapeHtml(customer.email || state.user?.email || '')}"></div>
    <div class="field"><label for="profile-phone">Phone</label><input id="profile-phone" name="phone" type="tel" required minlength="5" maxlength="30" autocomplete="tel" value="${escapeHtml(customer.phone || '')}"></div>
    <div class="field"><label for="profile-license">Driver licence number</label><input id="profile-license" name="driverLicenseNumber" required minlength="5" maxlength="60" value="${escapeHtml(customer.driverLicenseNumber || '')}"></div>
  </div>`;
}

function renderModal() {
  if (!state.modal) {
    modalRoot.innerHTML = '';
    return;
  }
  let content = '';
  if (state.modal.type === 'auth') {
    content = renderAuthModal();
  } else if (state.modal.type === 'profile') {
    content = modalFrame('Driver profile', 'Add the details needed to place a reservation.', `
      <form class="modal-form" id="profile-form">${profileFields()}<p class="form-error" id="modal-error" role="alert"></p><div class="form-footer"><p>Only used for your rental profile.</p><button class="button" type="submit">Save profile ${icon('arrow')}</button></div></form>`, true);
  } else if (state.modal.type === 'booking') {
    const vehicle = state.modal.vehicle;
    content = modalFrame('Plan your rental', 'Choose your pickup and return dates to see an estimate.', `
      <div class="modal-vehicle-summary">${vehicleVisual(vehicle)}<span><strong>${escapeHtml(`${vehicle.brand} ${vehicle.model}`)}</strong><small>${money(vehicle.dailyPrice)} per day · ${escapeHtml(vehicle.agency?.city || 'LocaCar agency')}</small></span></div>
      <form class="modal-form" id="booking-form" data-id="${vehicle.id}">
        <div class="form-grid"><div class="field"><label for="booking-start">Pickup date</label><input id="booking-start" name="startDate" type="date" min="${dateValue()}" value="${dateValue(1)}" required></div><div class="field"><label for="booking-end">Return date</label><input id="booking-end" name="endDate" type="date" min="${dateValue(1)}" value="${dateValue(2)}" required></div></div>
        <div class="price-estimate"><span>Estimated total <small id="booking-days">· 1 day minimum</small></span><strong id="booking-total">${money(vehicle.dailyPrice)}</strong></div>
        <p class="form-error" id="modal-error" role="alert"></p>
        <div class="form-footer"><p>Final price is confirmed by the API.</p><button class="button" type="submit">Request booking ${icon('arrow')}</button></div>
      </form>`, true);
  } else if (state.modal.type === 'vehicle') {
    const vehicle = state.modal.vehicle || {};
    const editing = Boolean(vehicle.id);
    content = modalFrame(editing ? 'Update vehicle' : 'Add a vehicle', 'Keep the fleet details accurate for customers.', `
      <form class="modal-form" id="vehicle-form" data-id="${escapeHtml(vehicle.id || '')}">
        <div class="form-grid">
          <div class="field"><label for="vehicle-brand">Brand</label><input id="vehicle-brand" name="brand" required minlength="2" maxlength="100" value="${escapeHtml(vehicle.brand || '')}"></div>
          <div class="field"><label for="vehicle-model">Model</label><input id="vehicle-model" name="model" required minlength="2" maxlength="100" value="${escapeHtml(vehicle.model || '')}"></div>
          <div class="field"><label for="vehicle-category">Category</label><select id="vehicle-category" name="category" required>${Object.entries(categories).map(([key, label]) => `<option value="${key}"${vehicle.category === key ? ' selected' : ''}>${label}</option>`).join('')}</select></div>
          <div class="field"><label for="vehicle-price">Price per day (€)</label><input id="vehicle-price" name="dailyPrice" type="number" min="1" step=".01" required value="${escapeHtml(vehicle.dailyPrice || '')}"></div>
          <div class="field"><label for="vehicle-year">Year</label><input id="vehicle-year" name="year" type="number" min="1980" max="${new Date().getFullYear() + 1}" required value="${escapeHtml(vehicle.year || new Date().getFullYear())}"></div>
          <div class="field"><label for="vehicle-plate">Registration</label><input id="vehicle-plate" name="licensePlate" required minlength="2" maxlength="20" value="${escapeHtml(vehicle.licensePlate || '')}"></div>
          <div class="field form-span"><label for="vehicle-agency">Agency</label><select id="vehicle-agency" name="agencyId" required>${state.agencies.map((agency) => `<option value="${agency.id}"${Number(vehicle.agencyId) === agency.id ? ' selected' : ''}>${escapeHtml(agency.name)} · ${escapeHtml(agency.city)}</option>`).join('')}</select></div>
          <label class="check-field form-span"><input name="isAvailable" type="checkbox"${vehicle.isAvailable !== false ? ' checked' : ''}><span>Available for booking</span></label>
        </div>
        <p class="form-error" id="modal-error" role="alert"></p>
        <div class="form-footer"><p>Required fields must be complete.</p><button class="button" type="submit">${editing ? 'Save changes' : 'Add to fleet'} ${icon('arrow')}</button></div>
      </form>`, true);
  } else if (state.modal.type === 'agency') {
    const agency = state.modal.agency || {};
    const editing = Boolean(agency.id);
    content = modalFrame(editing ? 'Edit agency' : 'Add an agency', 'Set up a location for vehicle pickup.', `
      <form class="modal-form" id="agency-form" data-id="${escapeHtml(agency.id || '')}">
        <div class="form-grid">
          <div class="field form-span"><label for="agency-name">Agency name</label><input id="agency-name" name="name" required minlength="2" maxlength="120" value="${escapeHtml(agency.name || '')}"></div>
          <div class="field form-span"><label for="agency-address">Street address</label><input id="agency-address" name="address" required minlength="3" maxlength="255" value="${escapeHtml(agency.address || '')}"></div>
          <div class="field"><label for="agency-city">City</label><input id="agency-city" name="city" required minlength="2" maxlength="100" value="${escapeHtml(agency.city || '')}"></div>
          <div class="field"><label for="agency-phone">Phone</label><input id="agency-phone" name="phone" type="tel" required minlength="5" maxlength="30" value="${escapeHtml(agency.phone || '')}"></div>
          <div class="field form-span"><label for="agency-email">Email</label><input id="agency-email" name="email" type="email" required value="${escapeHtml(agency.email || '')}"></div>
        </div>
        <p class="form-error" id="modal-error" role="alert"></p>
        <div class="form-footer"><p>Used in customer vehicle listings.</p><button class="button" type="submit">${editing ? 'Save changes' : 'Add agency'} ${icon('arrow')}</button></div>
      </form>`, true);
  } else if (state.modal.type === 'customer') {
    const customer = state.modal.customer;
    content = modalFrame('Update driver details', 'Changes are saved to the customer record.', `
      <form class="modal-form" id="customer-form" data-id="${customer.id}">
        ${profileFields(customer)}
        <p class="form-error" id="modal-error" role="alert"></p>
        <div class="form-footer"><p>Customer #${customer.id}</p><button class="button" type="submit">Save changes ${icon('arrow')}</button></div>
      </form>`, true);
  }
  modalRoot.innerHTML = content;
  const start = modalRoot.querySelector('#booking-start');
  if (start) updateBookingEstimate();
}

function setModalError(message) {
  const element = modalRoot.querySelector('#modal-error');
  if (element) element.textContent = message;
}

function openBooking(vehicleId) {
  if (state.profileMissing) {
    state.modal = { type: 'profile' };
    renderModal();
    return;
  }
  const vehicle = state.vehicles.find((item) => item.id === Number(vehicleId));
  if (!vehicle) {
    showToast('This vehicle is no longer available. Refresh the fleet and try again.', 'error');
    return;
  }
  state.modal = { type: 'booking', vehicle };
  renderModal();
}

function updateBookingEstimate() {
  const form = modalRoot.querySelector('#booking-form');
  if (!form) return;
  const vehicle = state.modal?.vehicle;
  const start = form.elements.startDate.value;
  const end = form.elements.endDate.value;
  const days = start && end ? Math.max(1, Math.ceil((new Date(`${end}T00:00:00Z`) - new Date(`${start}T00:00:00Z`)) / 86400000)) : 1;
  const total = Number(vehicle?.dailyPrice || 0) * days;
  const amount = modalRoot.querySelector('#booking-total');
  const dayCount = modalRoot.querySelector('#booking-days');
  if (amount) amount.textContent = money(total);
  if (dayCount) dayCount.textContent = `· ${days} ${days === 1 ? 'day' : 'days'}`;
}

function openProfileModal() {
  state.modal = { type: 'profile' };
  renderModal();
}

async function completeProfile(data) {
  await api('/api/customers', {
    method: 'POST',
    body: {
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      driverLicenseNumber: data.driverLicenseNumber.trim(),
    },
  });
  state.profileMissing = false;
  closeModal();
  showToast('Driver profile saved. You can now book a car.');
  if (state.page === 'bookings') await navigateTo('bookings');
}

async function handleAuthSubmit(event) {
  const form = event.target;
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  const submit = form.querySelector('[type="submit"]');
  if (submit) submit.disabled = true;
  try {
    if (form.id === 'login-form') {
      const session = await api('/api/auth/login', {
        method: 'POST',
        auth: false,
        body: { email: data.email.trim(), password: data.password },
      });
      setSession(session);
      state.modal = null;
      showToast(`Welcome back, ${session.user.name.split(' ')[0]}.`);
    } else {
      const firstName = data.firstName.trim();
      const lastName = data.lastName.trim();
      await api('/api/auth/register', {
        method: 'POST',
        auth: false,
        body: { name: `${firstName} ${lastName}`, email: data.email.trim(), password: data.password },
      });
      const session = await api('/api/auth/login', {
        method: 'POST',
        auth: false,
        body: { email: data.email.trim(), password: data.password },
      });
      setSession(session);
      try {
        await api('/api/customers', {
          method: 'POST',
          body: {
            firstName,
            lastName,
            email: data.email.trim(),
            phone: data.phone.trim(),
            driverLicenseNumber: data.driverLicenseNumber.trim(),
          },
        });
      } catch (error) {
        state.profileMissing = true;
        state.modal = { type: 'profile' };
        render();
        setModalError(error.message);
        return;
      }
      state.modal = null;
      showToast('Account created. Welcome to LocaCar!');
    }
    const nextPage = state.user.role === 'CLIENT' ? 'fleet' : 'dashboard';
    await navigateTo(nextPage);
  } catch (error) {
    setModalError(error.message);
    if (submit) submit.disabled = false;
  }
}

async function handleProfileSubmit(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target).entries());
  const submit = event.target.querySelector('[type="submit"]');
  if (submit) submit.disabled = true;
  try {
    await completeProfile(data);
  } catch (error) {
    setModalError(error.message);
    if (submit) submit.disabled = false;
  }
}

async function handleBookingSubmit(event) {
  event.preventDefault();
  if (state.profileMissing) {
    openProfileModal();
    return;
  }
  const form = event.target;
  const submit = form.querySelector('[type="submit"]');
  if (submit) submit.disabled = true;
  try {
    await api('/api/reservations', {
      method: 'POST',
      body: {
        vehicleId: Number(form.dataset.id),
        startDate: new Date(`${form.elements.startDate.value}T00:00:00.000Z`).toISOString(),
        endDate: new Date(`${form.elements.endDate.value}T00:00:00.000Z`).toISOString(),
      },
    });
    closeModal();
    showToast('Booking request sent. You can follow its status in My bookings.');
    await navigateTo('bookings');
  } catch (error) {
    if (error.code === 'CLIENT_PROFILE_REQUIRED') {
      state.profileMissing = true;
      state.modal = { type: 'profile' };
      renderModal();
      setModalError('Please add your driver details before booking.');
      return;
    }
    setModalError(error.message);
    if (submit) submit.disabled = false;
  }
}

async function handleVehicleSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const data = Object.fromEntries(new FormData(form).entries());
  const payload = {
    brand: data.brand.trim(),
    model: data.model.trim(),
    licensePlate: data.licensePlate.trim(),
    category: data.category,
    dailyPrice: Number(data.dailyPrice),
    year: Number(data.year),
    isAvailable: form.elements.isAvailable.checked,
    agencyId: Number(data.agencyId),
  };
  const id = form.dataset.id;
  const submit = form.querySelector('[type="submit"]');
  if (submit) submit.disabled = true;
  try {
    await api(id ? `/api/vehicles/${id}` : '/api/vehicles', { method: id ? 'PUT' : 'POST', body: payload });
    closeModal();
    showToast(id ? 'Vehicle updated.' : 'Vehicle added to the fleet.');
    await navigateTo('fleet');
  } catch (error) {
    setModalError(error.message);
    if (submit) submit.disabled = false;
  }
}

async function handleAgencySubmit(event) {
  event.preventDefault();
  const form = event.target;
  const data = Object.fromEntries(new FormData(form).entries());
  const payload = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value.trim()]));
  const id = form.dataset.id;
  const submit = form.querySelector('[type="submit"]');
  if (submit) submit.disabled = true;
  try {
    await api(id ? `/api/agencies/${id}` : '/api/agencies', { method: id ? 'PUT' : 'POST', body: payload });
    closeModal();
    showToast(id ? 'Agency updated.' : 'Agency added.');
    await navigateTo('agencies');
  } catch (error) {
    setModalError(error.message);
    if (submit) submit.disabled = false;
  }
}

async function handleCustomerSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const raw = Object.fromEntries(new FormData(form).entries());
  const payload = {
    firstName: raw.firstName.trim(),
    lastName: raw.lastName.trim(),
    email: raw.email.trim(),
    phone: raw.phone.trim(),
    driverLicenseNumber: raw.driverLicenseNumber.trim(),
  };
  const submit = form.querySelector('[type="submit"]');
  if (submit) submit.disabled = true;
  try {
    await api(`/api/customers/${form.dataset.id}`, { method: 'PUT', body: payload });
    closeModal();
    showToast('Customer details updated.');
    await navigateTo('customers');
  } catch (error) {
    setModalError(error.message);
    if (submit) submit.disabled = false;
  }
}

async function handleSubmit(event) {
  if (event.target.id === 'filter-form') {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target).entries());
    state.filters = { search: data.search, category: data.category, maxPrice: data.maxPrice };
    render();
    return;
  }
  if (event.target.id === 'login-form' || event.target.id === 'register-form') return handleAuthSubmit(event);
  if (event.target.id === 'profile-form') return handleProfileSubmit(event);
  if (event.target.id === 'booking-form') return handleBookingSubmit(event);
  if (event.target.id === 'vehicle-form') return handleVehicleSubmit(event);
  if (event.target.id === 'agency-form') return handleAgencySubmit(event);
  if (event.target.id === 'customer-form') return handleCustomerSubmit(event);
}

async function performReservationAction(id, operation) {
  if (operation === 'cancel' && !window.confirm(`Cancel reservation #LC-${String(id).padStart(4, '0')}?`)) return;
  try {
    await api(`/api/reservations/${id}/${operation}`, { method: 'POST' });
    showToast(operation === 'confirm' ? 'Reservation confirmed.' : operation === 'complete' ? 'Reservation marked complete.' : 'Reservation cancelled.');
    await navigateTo(state.page);
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function deleteRecord(path, label, page) {
  if (!window.confirm(`Delete this ${label}? This action cannot be undone.`)) return;
  try {
    await api(path, { method: 'DELETE' });
    showToast(`${label[0].toUpperCase()}${label.slice(1)} deleted.`);
    await navigateTo(page);
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function logout() {
  let revokeError;
  try {
    await api('/api/auth/logout', { method: 'POST', auth: false, allowRefresh: false });
  } catch (error) {
    revokeError = error;
  }
  clearSession();
  state.modal = null;
  render();
  showToast(
    revokeError ? 'Signed out locally, but the server could not revoke the session.' : 'You have signed out.',
    revokeError ? 'error' : 'success',
  );
}

document.addEventListener('click', async (event) => {
  const pageButton = event.target.closest('[data-page]');
  if (pageButton) {
    event.preventDefault();
    await navigateTo(pageButton.dataset.page);
    return;
  }

  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;

  if (action === 'close-modal') {
    if (target.classList.contains('modal-backdrop') && event.target !== target) return;
    closeModal();
  } else if (action === 'home') {
    event.preventDefault();
    if (state.user) await navigateTo(state.user.role === 'CLIENT' ? 'fleet' : 'dashboard');
    else {
      state.modal = null;
      render();
    }
  } else if (action === 'show-auth') {
    openAuth(target.dataset.mode);
  } else if (action === 'logout') {
    await logout();
  } else if (action === 'demo-login') {
    const form = modalRoot.querySelector('#login-form');
    if (!form) return;
    form.elements.email.value = target.dataset.email;
    form.elements.password.value = target.dataset.password;
    form.requestSubmit();
  } else if (action === 'reset-filters') {
    state.filters = { search: '', category: '', maxPrice: '' };
    render();
  } else if (action === 'book') {
    openBooking(target.dataset.id);
  } else if (action === 'complete-profile') {
    openProfileModal();
  } else if (action === 'reservation-action') {
    await performReservationAction(target.dataset.id, target.dataset.operation);
  } else if (action === 'new-vehicle') {
    if (!state.agencies.length) {
      try {
        await loadAgencies();
      } catch (error) {
        showToast(error.message, 'error');
        return;
      }
    }
    if (!state.agencies.length) {
      showToast('Add an agency before adding a vehicle.', 'error');
      return;
    }
    state.modal = { type: 'vehicle' };
    renderModal();
  } else if (action === 'edit-vehicle') {
    const vehicle = state.vehicles.find((item) => item.id === Number(target.dataset.id));
    if (!state.agencies.length) await loadAgencies().catch((error) => showToast(error.message, 'error'));
    if (vehicle) {
      state.modal = { type: 'vehicle', vehicle };
      renderModal();
    }
  } else if (action === 'delete-vehicle') {
    await deleteRecord(`/api/vehicles/${target.dataset.id}`, 'vehicle', 'fleet');
  } else if (action === 'new-agency') {
    state.modal = { type: 'agency' };
    renderModal();
  } else if (action === 'edit-agency') {
    const agency = state.agencies.find((item) => item.id === Number(target.dataset.id));
    if (agency) {
      state.modal = { type: 'agency', agency };
      renderModal();
    }
  } else if (action === 'delete-agency') {
    await deleteRecord(`/api/agencies/${target.dataset.id}`, 'agency', 'agencies');
  } else if (action === 'edit-customer') {
    const customer = state.customers.find((item) => item.id === Number(target.dataset.id));
    if (customer) {
      state.modal = { type: 'customer', customer };
      renderModal();
    }
  } else if (action === 'delete-customer') {
    await deleteRecord(`/api/customers/${target.dataset.id}`, 'customer', 'customers');
  }
});

document.addEventListener('submit', (event) => {
  handleSubmit(event).catch((error) => showToast(error.message, 'error'));
});

document.addEventListener('input', (event) => {
  if (event.target.matches('#booking-start, #booking-end')) updateBookingEstimate();
});

document.addEventListener('change', (event) => {
  if (event.target.matches('#booking-start, #booking-end')) updateBookingEstimate();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.modal) closeModal();
});

async function bootstrap() {
  render();
  if (localStorage.getItem('locacar-session') !== 'active') return;
  try {
    if (!await refreshAccessToken()) {
      render();
      return;
    }
    state.user = await api('/api/auth/me', { allowRefresh: false });
    await navigateTo(state.user.role === 'CLIENT' ? 'fleet' : 'dashboard');
  } catch (error) {
    clearSession();
    render();
    showToast(error.message, 'error');
  }
}

bootstrap();
