/**
 * THE GLASS HOUSE ESTATE · MAIN SITE INTERACTIONS
 * Sticky Navbar Transition, Fullscreen Mobile Menu, FAQ Accordion, Parallax
 */

document.addEventListener('DOMContentLoaded', () => {
  // 0. Architectural Logo-Draw Preloader (Injected globally across all pages)
  const loader = document.createElement('div');
  loader.className = 'site-loader';
  loader.setAttribute('aria-hidden', 'true');
  loader.innerHTML = `
    <svg class="site-loader-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 118 148" fill="none">
      <path class="loader-house" pathLength="100" d="M58 130 H12 V48 L55 10 L98 48 V110" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="square" stroke-linejoin="miter"/>
      <path class="loader-stem" pathLength="100" d="M55 10 V88" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="square"/>
      <text class="loader-word loader-word-1" x="64" y="88" fill="#FFFFFF" font-family="'Inter', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif" font-size="22" font-weight="500" letter-spacing="0.5">iny</text>
      <text class="loader-word loader-word-2" x="64" y="131" fill="#FFFFFF" font-family="'Inter', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif" font-size="22" font-weight="500" letter-spacing="0.5">iving</text>
    </svg>
    <span class="site-loader-sub">Karjat · Western Ghats</span>
    <div class="site-loader-track"><span class="site-loader-bar"></span></div>
  `;
  document.body.prepend(loader);

  let loaderDismissed = false;
  const startTime = performance.now();
  const minDisplayMs = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 3050;

  const dismissLoader = () => {
    if (loaderDismissed) return;
    const elapsed = performance.now() - startTime;
    const remaining = Math.max(0, minDisplayMs - elapsed);
    setTimeout(() => {
      if (loaderDismissed) return;
      loaderDismissed = true;
      loader.classList.add('is-done');
      setTimeout(() => loader.remove(), 1150);
    }, remaining);
  };

  if (document.readyState === 'complete') {
    dismissLoader();
  } else {
    window.addEventListener('load', dismissLoader, { once: true });
    setTimeout(dismissLoader, 4200);
  }

  // 1. Sticky Navbar & Scroll Progress Bar
  const siteNavbar = document.getElementById('villaNavbar');
  const heroContent = document.querySelector('.hero-nature-center');
  const parallaxSections = document.querySelectorAll('[data-parallax-section]');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const progressBar = document.createElement('div');
  progressBar.className = 'scroll-progress-bar';
  document.body.appendChild(progressBar);

  let isTicking = false;

  const updateParallax = () => {
    if (prefersReducedMotion || parallaxSections.length === 0) return;
    const vh = window.innerHeight;
    parallaxSections.forEach(section => {
      const img = section.querySelector('[data-parallax-img]');
      if (!img) return;
      const rect = section.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) return;
      const progress = (rect.top + rect.height / 2 - vh / 2) / (vh + rect.height);
      const maxShift = Math.min(90, rect.height * 0.14);
      const offsetY = (progress * maxShift * 2).toFixed(2);
      img.style.transform = `translate3d(0, ${offsetY}px, 0)`;
    });
  };

  const handleScroll = () => {
    const scrolled = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(100, (scrolled / maxScroll) * 100) : 0;
    progressBar.style.width = `${progress}%`;

    if (siteNavbar) {
      siteNavbar.classList.toggle('scrolled', scrolled > 60);
    }

    const topBtn = document.querySelector('.floating-top-btn');
    if (topBtn) {
      topBtn.classList.toggle('is-visible', scrolled > 420);
    }

    updateParallax();
  };

  handleScroll();

  window.addEventListener('scroll', () => {
    if (!isTicking) {
      window.requestAnimationFrame(() => {
        handleScroll();
        isTicking = false;
      });
      isTicking = true;
    }
  }, { passive: true });

  // 2. Fullscreen Mobile Navigation
  const openMenuBtn = document.getElementById('openMenuBtn');
  const closeMenuBtn = document.getElementById('closeMenuBtn');
  const menuOverlay = document.getElementById('fullscreenMenuModal');
  const overlayLinks = document.querySelectorAll('.fullscreen-nav-link');

  if (openMenuBtn && menuOverlay) {
    openMenuBtn.addEventListener('click', () => {
      menuOverlay.classList.add('active');
      document.body.style.overflow = 'hidden';
    });
  }

  function closeMenu() {
    if (menuOverlay) {
      menuOverlay.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  if (closeMenuBtn) closeMenuBtn.addEventListener('click', closeMenu);
  overlayLinks.forEach(link => link.addEventListener('click', closeMenu));

  // 3. FAQ Accordion Logic
  const faqCards = document.querySelectorAll('.faq-card');
  faqCards.forEach(card => {
    const btn = card.querySelector('.faq-question-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        const isOpen = card.classList.contains('open');
        // Close others
        faqCards.forEach(c => c.classList.remove('open'));
        // Toggle current
        if (!isOpen) {
          card.classList.add('open');
        }
      });
    }
  });

  // 4. Native IntersectionObserver Scroll-Reveal Engine
  const revealTargets = document.querySelectorAll('[data-aos]');
  if ('IntersectionObserver' in window && revealTargets.length > 0) {
    document.documentElement.classList.add('reveal-ready');
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view', 'aos-animate');
          observer.unobserve(entry.target);
        }
      });
    }, {
      root: null,
      rootMargin: '0px 0px -50px 0px',
      threshold: 0.08
    });

    revealTargets.forEach(el => {
      const delay = el.getAttribute('data-aos-delay');
      if (delay) {
        el.style.transitionDelay = `${delay}ms`;
      }
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.classList.add('in-view', 'aos-animate');
      } else {
        revealObserver.observe(el);
      }
    });
  } else {
    revealTargets.forEach(el => el.classList.add('in-view', 'aos-animate'));
  }

  // 5. Right-Side Booking Drawer Modal
  const bookingDrawerOverlay = document.getElementById('bookingDrawerOverlay');
  const closeBookingDrawerBtn = document.getElementById('closeBookingDrawerBtn');
  const bookingDrawerTriggers = document.querySelectorAll('.nav-book-pill, [data-open-booking-drawer]');

  function openBookingDrawer(e) {
    if (!bookingDrawerOverlay) return;
    if (e) e.preventDefault();
    bookingDrawerOverlay.classList.add('active');
    bookingDrawerOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeBookingDrawer() {
    if (!bookingDrawerOverlay) return;
    bookingDrawerOverlay.classList.remove('active');
    bookingDrawerOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (bookingDrawerOverlay) {
    bookingDrawerTriggers.forEach(trigger => {
      if ((trigger.getAttribute('href') || '').startsWith('tel:')) return;
      trigger.addEventListener('click', openBookingDrawer);
    });
    closeBookingDrawerBtn?.addEventListener('click', closeBookingDrawer);
    bookingDrawerOverlay.addEventListener('click', (e) => {
      if (e.target === bookingDrawerOverlay) closeBookingDrawer();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && bookingDrawerOverlay.classList.contains('active')) {
        closeBookingDrawer();
      }
    });
  }

  // 6. Testimonials Swiper Slider
  const testimonialsEl = document.getElementById('testimonialsSwiper');
  if (testimonialsEl && typeof Swiper !== 'undefined') {
    new Swiper(testimonialsEl, {
      slidesPerView: 1,
      spaceBetween: 20,
      loop: true,
      speed: 650,
      grabCursor: true,
      keyboard: {
        enabled: true,
      },
      autoplay: {
        delay: 5000,
        disableOnInteraction: false,
        pauseOnMouseEnter: true,
      },
      navigation: {
        prevEl: '.testimonials-prev',
        nextEl: '.testimonials-next',
      },
      pagination: {
        el: '.testimonials-pagination',
        clickable: true,
      },
      breakpoints: {
        768: {
          slidesPerView: 2,
          spaceBetween: 24,
        },
        1024: {
          slidesPerView: 3,
          spaceBetween: 28,
        },
      },
    });
  }

  // 7. Kinetic Button Text-Roll Hover Effect
  const rollBtnSelector = [
    '.btn-pill-primary',
    '.btn-pill-outline',
    '.btn-hero-pill',
    '.nav-book-pill',
    '.btn-luxury-primary',
    '.btn-luxury-outline',
    '.filter-tab-btn',
    '.gallery-filter-btn',
  ].join(', ');

  document.querySelectorAll(rollBtnSelector).forEach(btn => {
    if (btn.querySelector('.btn-roll') || btn.querySelector('svg')) return;
    const onlyChild = btn.children.length === 1 && btn.firstElementChild.tagName === 'SPAN'
      ? btn.firstElementChild
      : null;
    const target = onlyChild || (btn.children.length === 0 ? btn : null);
    if (!target) return;

    const label = target.textContent.trim();
    if (!label) return;

    const mask = document.createElement('span');
    mask.className = 'btn-roll';

    const inner = document.createElement('span');
    inner.className = 'btn-roll-text';
    inner.setAttribute('data-text', label);
    inner.textContent = label;

    mask.appendChild(inner);
    target.textContent = '';
    target.appendChild(mask);
  });

  // 8. Interactive Architecture Split Showcase (#explore)
  const archShowcase = document.querySelector('[data-arch-showcase]');
  if (archShowcase) {
    const triggers = archShowcase.querySelectorAll('[data-arch-trigger]');
    const slides = archShowcase.querySelectorAll('[data-arch-slide]');
    const bars = archShowcase.querySelectorAll('[data-arch-bar]');
    const currentEl = archShowcase.querySelector('[data-arch-current]');
    const tagEl = archShowcase.querySelector('[data-arch-tag]');
    const captionEl = archShowcase.querySelector('[data-arch-caption]');

    const meta = [
      { tag: '01 · ARCHITECTURE', caption: 'Hand-plastered walls, clay-tiled eaves & sweeping Sahyadri ridge views.' },
      { tag: '02 · INTERIORS', caption: 'Cool lime-plastered walls, reclaimed teak bed & calm morning valley light.' },
      { tag: '03 · LIVING PAVILION', caption: 'Arched glass doors opening straight onto sunlit banana groves and courtyards.' },
      { tag: '04 · DINING', caption: 'Fresh home-cooked Maharashtrian meals served around your schedule.' },
    ];

    const activateSlide = (index) => {
      triggers.forEach((btn, i) => {
        const active = i === index;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      slides.forEach((slide, i) => slide.classList.toggle('is-active', i === index));
      bars.forEach((bar, i) => bar.classList.toggle('is-active', i === index));
      if (currentEl) currentEl.textContent = String(index + 1).padStart(2, '0');
      if (tagEl && meta[index]) tagEl.textContent = meta[index].tag;
      if (captionEl && meta[index]) captionEl.textContent = meta[index].caption;
    };

    triggers.forEach((btn, i) => {
      btn.addEventListener('click', () => activateSlide(i));
      btn.addEventListener('mouseenter', () => {
        if (window.matchMedia('(hover: hover)').matches) activateSlide(i);
      });
    });

    bars.forEach((bar, i) => {
      bar.addEventListener('click', () => activateSlide(i));
    });
  }

  // 9. Dark Amenities Cursor Spotlight Tracking
  document.querySelectorAll('.section-amenities .amenity-card').forEach(card => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  // 10. Staggered Scroll-Reveal for Gallery Items
  const galleryCards = document.querySelectorAll('#galleryGrid .gallery-item');
  if (galleryCards.length > 0 && 'IntersectionObserver' in window && !prefersReducedMotion) {
    galleryCards.forEach((card, i) => {
      card.setAttribute('data-aos', 'fade-up');
      card.style.transitionDelay = `${(i % 4) * 70}ms`;
    });
    const galObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view', 'aos-animate');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    galleryCards.forEach(card => galObserver.observe(card));
  }
});

