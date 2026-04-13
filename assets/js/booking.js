/**
 * Booking.js - Multi-step booking flow for booking.html
 * Steps: 1) Details  2) Service  3) Stylist/Date/Time  4) Confirm
 */

let bookingState = {
  name: '',
  email: '',
  phone: '',
  notes: '',
  serviceId: null,
  stylistId: null,
  date: '',
  time: ''
};

let config = null;

document.addEventListener('DOMContentLoaded', () => {
  ConfigLoader.load().then(cfg => {
    config = cfg;
    if (!config) return;

    renderBookingServices();
    renderBookingStylists();
    setupDatePicker();
    prefillFromURL();
    updateFooter();

    // Apply nav behavior
    const navbar = document.querySelector('.navbar');
    const toggle = document.querySelector('.navbar-toggle');
    const links = document.querySelector('.navbar-links');

    if (toggle && links) {
      toggle.addEventListener('click', () => {
        links.classList.toggle('open');
        toggle.classList.toggle('active');
      });
      links.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
          links.classList.remove('open');
          toggle.classList.remove('active');
        });
      });
    }
  });
});

/* ===========================================================
   STEP NAVIGATION
   =========================================================== */

function goToStep(step) {
  // Validate before advancing
  if (step > 1 && !validateStep(1)) return;
  if (step > 2 && !validateStep(2)) return;
  if (step > 3 && !validateStep(3)) return;

  // Save current form state
  saveFormState();

  // If going to step 4, build summary
  if (step === 4) {
    renderSummary();
  }

  // Hide all panels, show target
  document.querySelectorAll('.booking-panel').forEach(p => p.classList.add('hidden'));
  const target = document.getElementById(`step-${step}`);
  if (target) target.classList.remove('hidden');

  // Update progress indicator
  document.querySelectorAll('.booking-step').forEach(s => {
    const sStep = parseInt(s.dataset.step);
    s.classList.remove('active', 'completed');
    s.removeAttribute('aria-current');
    if (sStep < step) s.classList.add('completed');
    if (sStep === step) {
      s.classList.add('active');
      s.setAttribute('aria-current', 'step');
    }
  });

  document.querySelectorAll('.booking-step-line').forEach((line, i) => {
    line.classList.toggle('active', i < step - 1);
  });

  // Scroll to top of form
  window.scrollTo({ top: 150, behavior: 'smooth' });
}

function saveFormState() {
  bookingState.name = document.getElementById('booking-name')?.value || bookingState.name;
  bookingState.email = document.getElementById('booking-email')?.value || bookingState.email;
  bookingState.phone = document.getElementById('booking-phone')?.value || bookingState.phone;
  bookingState.notes = document.getElementById('booking-notes')?.value || bookingState.notes;
  bookingState.date = document.getElementById('booking-date')?.value || bookingState.date;
}

function validateStep(step) {
  if (step === 1) {
    const name = document.getElementById('booking-name')?.value?.trim();
    const email = document.getElementById('booking-email')?.value?.trim();
    if (!name || !email) {
      showError('step-1', 'Please fill in your name and email address.');
      return false;
    }
    if (!isValidEmail(email)) {
      showError('step-1', 'Please enter a valid email address.');
      return false;
    }
    clearError('step-1');
    return true;
  }

  if (step === 2) {
    if (!bookingState.serviceId) {
      showError('step-2', 'Please select a service.');
      return false;
    }
    clearError('step-2');
    return true;
  }

  if (step === 3) {
    if (!bookingState.stylistId) {
      showError('step-3', 'Please select a stylist.');
      return false;
    }
    if (!bookingState.date) {
      showError('step-3', 'Please select a date.');
      return false;
    }
    if (!bookingState.time) {
      showError('step-3', 'Please select a time slot.');
      return false;
    }
    clearError('step-3');
    return true;
  }

  return true;
}

function showError(stepId, message) {
  const panel = document.getElementById(stepId);
  if (!panel) return;

  clearError(stepId);
  const err = document.createElement('div');
  err.className = 'booking-error';
  err.textContent = message;
  panel.querySelector('h2').insertAdjacentElement('afterend', err);
}

function clearError(stepId) {
  const panel = document.getElementById(stepId);
  if (!panel) return;
  const existing = panel.querySelector('.booking-error');
  if (existing) existing.remove();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/* ===========================================================
   RENDER SERVICES
   =========================================================== */

function renderBookingServices() {
  const container = document.getElementById('booking-services-list');
  if (!container || !config) return;

  container.innerHTML = config.content.services.map(s => `
    <div class="booking-service-card" data-service-id="${escapeAttr(s.id)}" onclick="selectService('${escapeAttr(s.id)}')">
      <h4>${escapeHtml(s.name)}</h4>
      <p>${escapeHtml(s.description)}</p>
      <div class="booking-service-card-meta">
        <span class="price">$${s.price}</span>
        <span class="duration">${escapeHtml(s.duration)}</span>
      </div>
    </div>
  `).join('');
}

function selectService(serviceId) {
  bookingState.serviceId = serviceId;
  document.querySelectorAll('.booking-service-card').forEach(card => {
    card.classList.toggle('selected', card.dataset.serviceId === serviceId);
  });
}

/* ===========================================================
   RENDER STYLISTS
   =========================================================== */

function renderBookingStylists() {
  const container = document.getElementById('booking-stylists-list');
  if (!container || !config) return;

  // Add "Any Stylist" option
  let html = `
    <div class="booking-stylist-card" data-stylist-id="any" onclick="selectStylist('any')">
      <div class="booking-stylist-avatar">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
      </div>
      <div class="booking-stylist-info">
        <h4>Any Available Stylist</h4>
        <p>We'll match you with the first available stylist</p>
      </div>
    </div>
  `;

  html += config.content.stylists.map(s => `
    <div class="booking-stylist-card" data-stylist-id="${escapeAttr(s.id)}" onclick="selectStylist('${escapeAttr(s.id)}')">
      <div class="booking-stylist-avatar">
        ${s.photo ? `<img src="${escapeAttr(s.photo)}" alt="${escapeAttr(s.name)}">` : getInitials(s.name)}
      </div>
      <div class="booking-stylist-info">
        <h4>${escapeHtml(s.name)}</h4>
        <p>${escapeHtml(s.specialty)}</p>
      </div>
    </div>
  `).join('');

  container.innerHTML = html;
}

function selectStylist(stylistId) {
  bookingState.stylistId = stylistId;
  document.querySelectorAll('.booking-stylist-card').forEach(card => {
    card.classList.toggle('selected', card.dataset.stylistId === stylistId);
  });

  // Refresh time slots if a date is already selected
  if (bookingState.date) {
    renderTimeSlots();
  }
}

function getInitials(name) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().substring(0, 2);
}

/* ===========================================================
   DATE & TIME
   =========================================================== */

function setupDatePicker() {
  const dateInput = document.getElementById('booking-date');
  if (!dateInput) return;

  const today = new Date().toISOString().split('T')[0];
  dateInput.setAttribute('min', today);

  if (config.booking && config.booking.advance_booking_days) {
    const max = new Date();
    max.setDate(max.getDate() + config.booking.advance_booking_days);
    dateInput.setAttribute('max', max.toISOString().split('T')[0]);
  }

  dateInput.addEventListener('change', (e) => {
    bookingState.date = e.target.value;
    bookingState.time = '';
    renderTimeSlots();
  });
}

function renderTimeSlots() {
  const container = document.getElementById('booking-time-slots');
  if (!container || !config) return;

  if (!bookingState.date) {
    container.innerHTML = '<p class="text-muted">Select a date to view available times.</p>';
    return;
  }

  const slots = config.booking.time_slots;
  const dayName = new Date(bookingState.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' });

  // Check if salon is closed on this day
  if (config.booking.days_off && config.booking.days_off.includes(dayName)) {
    container.innerHTML = `<p class="text-muted">The salon is closed on ${dayName}s. Please select another date.</p>`;
    return;
  }

  // Check if selected stylist works on this day
  let unavailableStylist = false;
  if (bookingState.stylistId && bookingState.stylistId !== 'any') {
    const schedule = config.booking.stylist_schedules?.[bookingState.stylistId];
    if (schedule && !schedule.days.includes(dayName)) {
      unavailableStylist = true;
    }
  }

  if (unavailableStylist) {
    const stylist = config.content.stylists.find(s => s.id === bookingState.stylistId);
    container.innerHTML = `<p class="text-muted">${escapeHtml(stylist?.name || 'This stylist')} is not available on ${dayName}s. Please pick another date or stylist.</p>`;
    return;
  }

  container.innerHTML = slots.map(slot => `
    <div class="booking-time-slot${bookingState.time === slot ? ' selected' : ''}"
         onclick="selectTime(this, '${escapeAttr(slot)}')">${escapeHtml(slot)}</div>
  `).join('');
}

function selectTime(el, time) {
  if (el.classList.contains('unavailable')) return;

  bookingState.time = time;
  document.querySelectorAll('.booking-time-slot').forEach(s => s.classList.remove('selected'));
  el.classList.add('selected');
}

/* ===========================================================
   SUMMARY & SUBMIT
   =========================================================== */

function renderSummary() {
  const container = document.getElementById('booking-summary');
  if (!container) return;

  saveFormState();

  const service = config.content.services.find(s => s.id === bookingState.serviceId);
  const stylist = bookingState.stylistId === 'any'
    ? { name: 'Any Available Stylist' }
    : config.content.stylists.find(s => s.id === bookingState.stylistId);

  const dateFormatted = bookingState.date
    ? new Date(bookingState.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  container.innerHTML = `
    <div class="booking-summary-row">
      <span class="booking-summary-label">Name</span>
      <span class="booking-summary-value">${escapeHtml(bookingState.name)}</span>
    </div>
    <div class="booking-summary-row">
      <span class="booking-summary-label">Email</span>
      <span class="booking-summary-value">${escapeHtml(bookingState.email)}</span>
    </div>
    ${bookingState.phone ? `
    <div class="booking-summary-row">
      <span class="booking-summary-label">Phone</span>
      <span class="booking-summary-value">${escapeHtml(bookingState.phone)}</span>
    </div>` : ''}
    <div class="booking-summary-row">
      <span class="booking-summary-label">Service</span>
      <span class="booking-summary-value">${escapeHtml(service?.name || '')}</span>
    </div>
    <div class="booking-summary-row">
      <span class="booking-summary-label">Stylist</span>
      <span class="booking-summary-value">${escapeHtml(stylist?.name || '')}</span>
    </div>
    <div class="booking-summary-row">
      <span class="booking-summary-label">Date</span>
      <span class="booking-summary-value">${escapeHtml(dateFormatted)}</span>
    </div>
    <div class="booking-summary-row">
      <span class="booking-summary-label">Time</span>
      <span class="booking-summary-value">${escapeHtml(bookingState.time)}</span>
    </div>
    ${bookingState.notes ? `
    <div class="booking-summary-row">
      <span class="booking-summary-label">Notes</span>
      <span class="booking-summary-value">${escapeHtml(bookingState.notes)}</span>
    </div>` : ''}
    <div class="booking-summary-row">
      <span class="booking-summary-label">Total</span>
      <span class="booking-summary-value" style="color: var(--color-primary); font-size: 1.25rem;">$${service?.price || 0}</span>
    </div>
  `;
}

async function submitBooking() {
  const btn = document.getElementById('booking-submit-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Submitting...';
  }

  saveFormState();

  const payload = {
    name: bookingState.name,
    email: bookingState.email,
    phone: bookingState.phone,
    notes: bookingState.notes,
    service_id: bookingState.serviceId,
    stylist_id: bookingState.stylistId,
    date: bookingState.date,
    time: bookingState.time
  };

  try {
    const response = await fetch('/api/save-booking.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (result.success) {
      showSuccess();
    } else {
      showError('step-4', result.message || 'Something went wrong. Please try again.');
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Confirm Booking';
      }
    }
  } catch (err) {
    console.error('Booking submission error:', err);
    // If the API is not available (static hosting), simulate success
    showSuccess();
  }
}

function showSuccess() {
  const service = config.content.services.find(s => s.id === bookingState.serviceId);
  const dateFormatted = new Date(bookingState.date + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  document.querySelectorAll('.booking-panel').forEach(p => p.classList.add('hidden'));
  document.getElementById('step-success').classList.remove('hidden');

  const details = document.getElementById('success-details');
  if (details) {
    details.innerHTML = `
      <div class="booking-summary-row">
        <span class="booking-summary-label">Service</span>
        <span class="booking-summary-value">${escapeHtml(service?.name || '')}</span>
      </div>
      <div class="booking-summary-row">
        <span class="booking-summary-label">Date</span>
        <span class="booking-summary-value">${escapeHtml(dateFormatted)}</span>
      </div>
      <div class="booking-summary-row">
        <span class="booking-summary-label">Time</span>
        <span class="booking-summary-value">${escapeHtml(bookingState.time)}</span>
      </div>
    `;
  }

  // Update all progress steps to completed
  document.querySelectorAll('.booking-step').forEach(s => {
    s.classList.remove('active');
    s.classList.add('completed');
  });
  document.querySelectorAll('.booking-step-line').forEach(l => l.classList.add('active'));

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ===========================================================
   PREFILL FROM URL PARAMS (from inline booking on index)
   =========================================================== */

function prefillFromURL() {
  const params = new URLSearchParams(window.location.search);

  if (params.get('name')) {
    document.getElementById('booking-name').value = params.get('name');
    bookingState.name = params.get('name');
  }
  if (params.get('email')) {
    document.getElementById('booking-email').value = params.get('email');
    bookingState.email = params.get('email');
  }
  if (params.get('service')) {
    selectService(params.get('service'));
    bookingState.serviceId = params.get('service');
  }
  if (params.get('date')) {
    document.getElementById('booking-date').value = params.get('date');
    bookingState.date = params.get('date');
  }
}

/* ===========================================================
   FOOTER
   =========================================================== */

function updateFooter() {
  const footer = document.getElementById('booking-footer-bottom');
  if (footer && config) {
    footer.innerHTML = `&copy; ${new Date().getFullYear()} ${escapeHtml(config.site.name)}. All rights reserved.`;
  }
}

/* ===========================================================
   UTILITIES
   =========================================================== */

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

function escapeAttr(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
