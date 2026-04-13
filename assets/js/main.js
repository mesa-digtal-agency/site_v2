/**
 * Main.js - Core functionality for the salon landing page
 * Handles: scroll animations, navbar behavior, dynamic content rendering,
 * component variant switching, and UI interactions
 */

document.addEventListener('DOMContentLoaded', () => {
  // Load config and render the page once ready
  ConfigLoader.load().then(() => {
    renderPage();
    initScrollAnimations();
    initNavbar();
    initLightbox();
  });
});

/* ===========================================================
   PAGE RENDERING - Populate all sections from config.json
   =========================================================== */

function renderPage() {
  const config = ConfigLoader.getConfig();
  if (!config) return;

  renderHero(config);
  renderAbout(config);
  renderGallery(config);
  renderServices(config);
  renderReviews(config);
  renderBookingForm(config);
  renderFooter(config);

  // Re-apply button styles after dynamic content is rendered
  ConfigLoader.applyButtonStyle();
}

/* --- Hero Section --- */
function renderHero(config) {
  const hero = document.getElementById('hero');
  if (!hero) return;

  const { content, theme } = config;
  const variant = theme.components.hero;

  // Set background image
  const heroBg = hero.querySelector('.hero-bg');
  if (heroBg && content.hero.background_image) {
    const imgUrl = content.hero.background_image.replace(/['"()\\]/g, '');
    heroBg.style.backgroundImage = `url('${imgUrl}')`;
  }

  // Set text content
  const headline = hero.querySelector('.hero-headline');
  const subheadline = hero.querySelector('.hero-subheadline');
  const cta = hero.querySelector('.hero-cta');

  if (headline) headline.textContent = content.hero.headline;
  if (subheadline) subheadline.textContent = content.hero.subheadline;
  if (cta) cta.textContent = content.hero.cta_text;

  // Apply hero variant
  hero.classList.remove('hero-split-screen', 'hero-fullscreen-video-bg');
  if (variant === 'split-screen') {
    hero.classList.add('hero-split-screen');
  } else if (variant === 'fullscreen-video-bg') {
    hero.classList.add('hero-fullscreen-video-bg');
  }
}

/* --- About Section --- */
function renderAbout(config) {
  const about = document.getElementById('about');
  if (!about) return;

  const { content, theme } = config;
  const variant = theme.components.about;
  const data = content.about;

  // Set content
  const title = about.querySelector('.about-text h2');
  const text = about.querySelector('.about-text p');
  const img = about.querySelector('.about-image img');

  if (title) title.textContent = data.title;
  if (text) text.textContent = data.text;
  if (img && data.image) {
    img.src = data.image;
    img.alt = `About ${config.site.name}`;
  }

  // Render features
  const featuresContainer = about.querySelector('.about-features');
  if (featuresContainer && data.features) {
    featuresContainer.innerHTML = data.features.map(f => `
      <div class="about-feature">
        <div class="about-feature-icon">
          ${getFeatureIcon(f.icon)}
        </div>
        <div>
          <h4>${escapeHtml(f.title)}</h4>
          <p>${escapeHtml(f.text)}</p>
        </div>
      </div>
    `).join('');
  }

  // Apply variant
  about.classList.remove('about-full-width-banner', 'about-stacked-centered');
  if (variant === 'full-width-banner') {
    about.classList.add('about-full-width-banner');
  } else if (variant === 'stacked-centered') {
    about.classList.add('about-stacked-centered');
  }
}

/* --- Gallery Section --- */
function renderGallery(config) {
  const galleryContainer = document.getElementById('gallery-container');
  if (!galleryContainer) return;

  const variant = config.theme.components.gallery;
  const items = config.content.gallery;

  galleryContainer.innerHTML = '';

  if (variant === 'horizontal-slider') {
    galleryContainer.className = 'gallery-slider';
    galleryContainer.innerHTML = items.map(item => `
      <div class="gallery-slider-item">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.caption)}" loading="lazy">
        <div class="gallery-caption">${escapeHtml(item.caption)}</div>
      </div>
    `).join('');

  } else if (variant === 'lightbox-grid') {
    galleryContainer.className = 'gallery-lightbox-grid';
    galleryContainer.innerHTML = items.map(item => `
      <div class="gallery-lightbox-item" data-src="${escapeHtml(item.image)}">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.caption)}" loading="lazy">
        <span class="gallery-zoom-icon">&#x2715;</span>
      </div>
    `).join('');

  } else {
    // Default: grid-masonry
    galleryContainer.className = 'gallery-masonry stagger-children';
    galleryContainer.innerHTML = items.map(item => `
      <div class="gallery-masonry-item">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.caption)}" loading="lazy">
        <div class="gallery-caption">${escapeHtml(item.caption)}</div>
      </div>
    `).join('');
  }
}

/* --- Services Section --- */
function renderServices(config) {
  const servicesContainer = document.getElementById('services-container');
  if (!servicesContainer) return;

  const variant = config.theme.components.services;
  const services = config.content.services;

  servicesContainer.innerHTML = '';

  if (variant === 'accordion-list') {
    servicesContainer.className = 'services-accordion';
    servicesContainer.innerHTML = services.map(s => `
      <div class="services-accordion-item">
        <div class="services-accordion-header" onclick="toggleAccordion(this)">
          <h3>${escapeHtml(s.name)}</h3>
          <div style="display:flex;align-items:center;gap:1rem;">
            <span class="services-accordion-price">$${s.price}</span>
            <svg class="services-accordion-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </div>
        </div>
        <div class="services-accordion-body">
          <div class="services-accordion-body-inner">
            <p>${escapeHtml(s.description)}</p>
            <span class="service-card-duration">${escapeHtml(s.duration)}</span>
          </div>
        </div>
      </div>
    `).join('');

  } else if (variant === 'tabbed-categories') {
    // Group services by category
    const categories = {};
    services.forEach(s => {
      const cat = s.category || 'General';
      if (!categories[cat]) categories[cat] = [];
      categories[cat].push(s);
    });
    const catKeys = Object.keys(categories);

    const tabsNav = catKeys.map((cat, i) =>
      `<button class="services-tab-btn${i === 0 ? ' active' : ''}" data-tab="${escapeAttr(cat)}" onclick="switchServiceTab('${escapeAttr(cat)}')">${escapeHtml(cat)}</button>`
    ).join('');

    const tabsContent = catKeys.map((cat, i) =>
      `<div class="services-tab-content${i === 0 ? ' active' : ''}" data-tab-content="${escapeAttr(cat)}">
        ${categories[cat].map(s => renderServiceCard(s)).join('')}
      </div>`
    ).join('');

    servicesContainer.innerHTML = `
      <div class="services-tabs-nav">${tabsNav}</div>
      ${tabsContent}
    `;
    servicesContainer.className = '';

  } else {
    // Default: card-grid
    servicesContainer.className = 'services-card-grid stagger-children';
    servicesContainer.innerHTML = services.map(s => renderServiceCard(s)).join('');
  }
}

function renderServiceCard(service) {
  return `
    <div class="service-card">
      <div class="service-card-category">${escapeHtml(service.category || '')}</div>
      <h3>${escapeHtml(service.name)}</h3>
      <p>${escapeHtml(service.description)}</p>
      <div class="service-card-footer">
        <span class="service-card-price">$${service.price}</span>
        <span class="service-card-duration">${escapeHtml(service.duration)}</span>
      </div>
    </div>
  `;
}

/* Accordion toggle for services */
function toggleAccordion(header) {
  const item = header.parentElement;
  const body = item.querySelector('.services-accordion-body');
  const isActive = item.classList.contains('active');

  // Close all
  document.querySelectorAll('.services-accordion-item').forEach(el => {
    el.classList.remove('active');
    el.querySelector('.services-accordion-body').style.maxHeight = null;
  });

  if (!isActive) {
    item.classList.add('active');
    body.style.maxHeight = body.scrollHeight + 'px';
  }
}

/* Tab switching for services */
function switchServiceTab(tabName) {
  document.querySelectorAll('.services-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.services-tab-content').forEach(content => {
    content.classList.toggle('active', content.dataset.tabContent === tabName);
  });
}

/* --- Reviews Section --- */
function renderReviews(config) {
  const reviewsContainer = document.getElementById('reviews-container');
  if (!reviewsContainer) return;

  const variant = config.theme.components.reviews;
  const reviews = config.content.reviews;

  reviewsContainer.innerHTML = '';

  if (variant === 'carousel-slider') {
    reviewsContainer.className = 'reviews-carousel';
    const slides = reviews.map(r => `
      <div class="reviews-carousel-slide">
        <div class="review-stars">${renderStars(r.rating)}</div>
        <p class="review-text">${escapeHtml(r.text)}</p>
        <div class="review-name">${escapeHtml(r.name)}</div>
        <div class="review-date text-muted" style="font-size:0.85rem;">${escapeHtml(r.date)}</div>
      </div>
    `).join('');

    const dots = reviews.map((_, i) =>
      `<button class="reviews-carousel-dot${i === 0 ? ' active' : ''}" data-index="${i}"></button>`
    ).join('');

    reviewsContainer.innerHTML = `
      <div class="reviews-carousel-track">${slides}</div>
      <div class="reviews-carousel-nav">${dots}</div>
    `;

    initReviewsCarousel();

  } else if (variant === 'quote-highlight') {
    reviewsContainer.className = 'reviews-quote-grid stagger-children';
    reviewsContainer.innerHTML = reviews.map(r => `
      <div class="review-quote-card">
        <div class="review-stars">${renderStars(r.rating)}</div>
        <p class="review-text">${escapeHtml(r.text)}</p>
        <div class="review-quote-footer">
          <div class="review-avatar">${getInitials(r.name)}</div>
          <div>
            <div class="review-name">${escapeHtml(r.name)}</div>
            <div class="review-date text-muted" style="font-size:0.8rem;">${escapeHtml(r.date)}</div>
          </div>
        </div>
      </div>
    `).join('');

  } else {
    // Default: google-maps-style
    reviewsContainer.className = 'reviews-grid stagger-children';
    reviewsContainer.innerHTML = reviews.map(r => `
      <div class="review-card">
        <div class="review-card-header">
          <div class="review-avatar">${r.photo ? `<img src="${escapeHtml(r.photo)}" alt="${escapeHtml(r.name)}">` : getInitials(r.name)}</div>
          <div class="review-meta">
            <div class="review-name">${escapeHtml(r.name)}</div>
            <div class="review-date">${escapeHtml(r.date)}</div>
          </div>
        </div>
        <div class="review-stars">${renderStars(r.rating)}</div>
        <p class="review-text">${escapeHtml(r.text)}</p>
      </div>
    `).join('');
  }
}

function renderStars(rating) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += `<span class="review-star${i > rating ? ' empty' : ''}">&#9733;</span>`;
  }
  return html;
}

function getInitials(name) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().substring(0, 2);
}

/* Reviews carousel controller */
let carouselInterval = null;

function initReviewsCarousel() {
  const track = document.querySelector('.reviews-carousel-track');
  const dots = document.querySelectorAll('.reviews-carousel-dot');
  if (!track || dots.length === 0) return;

  // Clear any existing interval from previous render
  if (carouselInterval) clearInterval(carouselInterval);

  let current = 0;

  function goTo(index) {
    current = index;
    track.style.transform = `translateX(-${current * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === current));
  }

  dots.forEach(dot => {
    dot.addEventListener('click', () => goTo(parseInt(dot.dataset.index)));
  });

  // Auto-advance every 5 seconds
  carouselInterval = setInterval(() => {
    goTo((current + 1) % dots.length);
  }, 5000);
}

/* --- Inline Booking Form --- */
function renderBookingForm(config) {
  const serviceSelect = document.getElementById('inline-service');
  if (!serviceSelect) return;

  const services = config.content.services;
  serviceSelect.innerHTML = '<option value="">Select a service...</option>' +
    services.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)} - $${s.price}</option>`).join('');

  // Set min date on date picker to today
  const dateInput = document.getElementById('inline-date');
  if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.setAttribute('min', today);

    // Set max date based on advance booking days
    if (config.booking && config.booking.advance_booking_days) {
      const max = new Date();
      max.setDate(max.getDate() + config.booking.advance_booking_days);
      dateInput.setAttribute('max', max.toISOString().split('T')[0]);
    }
  }
}

/* --- Footer --- */
function renderFooter(config) {
  const footer = document.getElementById('footer');
  if (!footer) return;

  const { content, theme, site } = config;
  const variant = theme.components.footer;
  const data = content.footer;

  // Footer CTA
  const ctaTitle = footer.querySelector('.footer-cta h2');
  const ctaText = footer.querySelector('.footer-cta p');
  if (ctaTitle) ctaTitle.textContent = data.cta_text;
  if (ctaText) ctaText.textContent = data.cta_subtext;

  // Footer content container
  const footerContent = document.getElementById('footer-content');
  if (!footerContent) return;

  if (variant === 'centered-minimal') {
    footerContent.className = 'footer-centered-minimal';
    footerContent.innerHTML = `
      <div class="footer-info">
        <p>${escapeHtml(data.address)}</p>
        <p>${escapeHtml(data.phone)} | ${escapeHtml(data.email)}</p>
        <p>${escapeHtml(data.hours)}</p>
      </div>
      <div class="footer-social">
        ${renderSocialLinks(data.social)}
      </div>
    `;
  } else {
    // Default: multi-column
    footerContent.className = 'footer-columns';
    footerContent.innerHTML = `
      <div class="footer-column">
        <h4>${escapeHtml(site.name)}</h4>
        <p class="footer-brand-description">${escapeHtml(data.address)}</p>
        <div class="footer-social">
          ${renderSocialLinks(data.social)}
        </div>
      </div>
      <div class="footer-column">
        <h4>Quick Links</h4>
        <a href="#about">About Us</a>
        <a href="#gallery">Gallery</a>
        <a href="#services">Services</a>
        <a href="booking.html">Book Now</a>
      </div>
      <div class="footer-column">
        <h4>Contact</h4>
        <p>${escapeHtml(data.phone)}</p>
        <p>${escapeHtml(data.email)}</p>
      </div>
      <div class="footer-column">
        <h4>Hours</h4>
        <p>${escapeHtml(data.hours)}</p>
      </div>
    `;
  }

  // Copyright year
  const copyright = footer.querySelector('.footer-bottom');
  if (copyright) {
    copyright.innerHTML = `&copy; ${new Date().getFullYear()} ${escapeHtml(site.name)}. All rights reserved.`;
  }
}

function renderSocialLinks(social) {
  if (!social) return '';
  const icons = {
    instagram: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="m16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>',
    facebook: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>',
    tiktok: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/></svg>',
    pinterest: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2C6.477 2 2 6.477 2 12c0 4.236 2.636 7.855 6.356 9.312-.088-.791-.167-2.005.035-2.868.181-.78 1.172-4.97 1.172-4.97s-.299-.598-.299-1.482c0-1.388.806-2.425 1.81-2.425.853 0 1.265.64 1.265 1.408 0 .858-.546 2.14-.828 3.33-.236.995.5 1.807 1.48 1.807 1.778 0 3.144-1.874 3.144-4.58 0-2.393-1.72-4.068-4.177-4.068-2.845 0-4.515 2.135-4.515 4.34 0 .859.331 1.781.745 2.282a.3.3 0 0 1 .069.288l-.278 1.133c-.044.183-.145.222-.335.134-1.249-.581-2.03-2.407-2.03-3.874 0-3.154 2.292-6.052 6.608-6.052 3.469 0 6.165 2.473 6.165 5.776 0 3.447-2.173 6.22-5.19 6.22-1.013 0-1.965-.527-2.291-1.148l-.623 2.378c-.226.869-.835 1.958-1.244 2.621.937.29 1.931.446 2.962.446 5.523 0 10-4.477 10-10S17.523 2 12 2z"/></svg>'
  };

  return Object.entries(social)
    .filter(([, url]) => url)
    .map(([platform, url]) =>
      `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="${platform}">${icons[platform] || platform}</a>`
    ).join('');
}

/* ===========================================================
   SCROLL ANIMATIONS - Intersection Observer
   =========================================================== */

function initScrollAnimations() {
  const animatedElements = document.querySelectorAll('.fade-in-up, .fade-in-left, .fade-in-right, .stagger-children');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    animatedElements.forEach(el => observer.observe(el));
  } else {
    // Fallback for older browsers
    animatedElements.forEach(el => el.classList.add('visible'));
  }
}

/* ===========================================================
   NAVBAR - Scroll behavior & mobile toggle
   =========================================================== */

function initNavbar() {
  const navbar = document.querySelector('.navbar');
  const toggle = document.querySelector('.navbar-toggle');
  const links = document.querySelector('.navbar-links');

  if (!navbar) return;

  // Scroll effect (add .scrolled class)
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 80);
  });

  // Mobile toggle
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      const isOpen = links.classList.toggle('open');
      toggle.classList.toggle('active');
      toggle.setAttribute('aria-expanded', isOpen);
    });

    // Close mobile menu on link click
    links.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        links.classList.remove('open');
        toggle.classList.remove('active');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }
}

/* ===========================================================
   LIGHTBOX
   =========================================================== */

function initLightbox() {
  const overlay = document.getElementById('lightbox-overlay');
  if (!overlay) return;

  document.addEventListener('click', (e) => {
    const item = e.target.closest('.gallery-lightbox-item, .gallery-masonry-item');
    if (item) {
      const img = item.querySelector('img');
      if (img) {
        overlay.querySelector('img').src = img.src;
        overlay.classList.add('active');
        overlay.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      }
    }
  });

  function closeLightbox() {
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target.classList.contains('lightbox-close')) {
      closeLightbox();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('active')) {
      closeLightbox();
    }
  });
}

/* ===========================================================
   INLINE BOOKING - Pass data to booking.html
   =========================================================== */

function continueBooking() {
  const name = document.getElementById('inline-name')?.value || '';
  const email = document.getElementById('inline-email')?.value || '';
  const service = document.getElementById('inline-service')?.value || '';
  const date = document.getElementById('inline-date')?.value || '';

  const params = new URLSearchParams({ name, email, service, date });
  window.location.href = `booking.html?${params.toString()}`;
}

/* ===========================================================
   UTILITY FUNCTIONS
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

function getFeatureIcon(iconName) {
  const icons = {
    scissors: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>',
    leaf: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 20A7 7 0 0 1 9.8 6.9C15.5 4.9 17 3.5 19 2c1 2 2 4.5 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
    heart: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    star: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    clock: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'
  };
  return icons[iconName] || icons.star;
}
