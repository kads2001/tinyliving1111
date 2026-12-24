/**
 * THE GLASS HOUSE ESTATE · MAIN SITE INTERACTIONS
 * Sticky Navbar Transition, Fullscreen Mobile Menu, FAQ Accordion, Parallax
 */

document.addEventListener('DOMContentLoaded', () => {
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

    if (heroContent && scrolled < window.innerHeight) {
      const fade = Math.max(0, 1 - scrolled / (window.innerHeight * 0.65));
      heroContent.style.opacity = fade.toFixed(3);
      heroContent.style.transform = `translate3d(0, ${scrolled * 0.14}px, 0)`;
    }

    updateParallax();
  };

  updateParallax();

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
    bookingDrawerTriggers.forEach(trigger => trigger.addEventListener('click', openBookingDrawer));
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
});

