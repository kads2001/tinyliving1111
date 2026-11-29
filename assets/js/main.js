/**
 * THE GLASS HOUSE ESTATE · MAIN SITE INTERACTIONS
 * Sticky Navbar Transition, Fullscreen Mobile Menu, FAQ Accordion, Parallax
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Sticky Navbar Scroll Transition
  const siteNavbar = document.getElementById('villaNavbar');
  let isTicking = false;

  window.addEventListener('scroll', () => {
    if (!isTicking) {
      window.requestAnimationFrame(() => {
        const scrolled = window.scrollY;
        if (siteNavbar) {
          if (scrolled > 60) {
            siteNavbar.classList.add('scrolled');
          } else {
            siteNavbar.classList.remove('scrolled');
          }
        }
        isTicking = false;
      });
      isTicking = true;
    }
  });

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

  // 4. Parallax Hero Effect
  const heroImg = document.getElementById('heroParallaxImg');
  if (heroImg) {
    window.addEventListener('scroll', () => {
      const scrolled = window.scrollY;
      if (scrolled < window.innerHeight) {
        heroImg.style.transform = `translateY(${scrolled * 0.22}px) scale(1.03)`;
      }
    });
  }

  // 5. AOS (Animate On Scroll) Initialization & Dynamic Fallback Engine
  if (typeof window.AOS !== 'undefined') {
    window.AOS.init({
      duration: 800,
      easing: 'ease-out-cubic',
      once: true,
      offset: 60
    });
  } else {
    // Highly performant native IntersectionObserver fallback
    const aosElements = document.querySelectorAll('[data-aos]');
    if ('IntersectionObserver' in window) {
      const aosObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('aos-animate');
            observer.unobserve(entry.target);
          }
        });
      }, {
        root: null,
        rootMargin: '0px 0px -40px 0px',
        threshold: 0.08
      });

      aosElements.forEach(el => aosObserver.observe(el));
    } else {
      // Fallback for older browsers
      aosElements.forEach(el => el.classList.add('aos-animate'));
    }
  }
});

