/**
 * THE GLASS HOUSE ESTATE · GALLERY & FULLSCREEN LIGHTBOX
 * Category filtering, keyboard navigation, previous/next controls
 */

document.addEventListener('DOMContentLoaded', () => {
  const filterBtns = document.querySelectorAll('.filter-tab-btn, .gallery-filter-btn');
  const galleryItems = document.querySelectorAll('.gallery-item, .gallery-item-card');
  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxActiveImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const btnClose = document.getElementById('lightboxClose');
  const btnPrev = document.getElementById('lightboxPrev');
  const btnNext = document.getElementById('lightboxNext');

  let activeIndex = 0;
  let visibleItems = Array.from(galleryItems);

  // 1. Category Filtering
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = (btn.getAttribute('data-filter') || 'all').toLowerCase().trim();
      const galleryGrid = document.getElementById('galleryGrid');
      if (galleryGrid) galleryGrid.classList.toggle('is-filtered', filter !== 'all');

      visibleItems = [];
      galleryItems.forEach(item => {
        const itemCategory = (item.getAttribute('data-category') || '').toLowerCase().trim();
        if (filter === 'all' || itemCategory === filter || itemCategory.includes(filter) || filter.includes(itemCategory)) {
          item.style.display = 'block';
          visibleItems.push(item);
        } else {
          item.style.display = 'none';
        }
      });
    });
  });

  // 2. Open Lightbox
  function openLightbox(index) {
    if (!lightboxModal || visibleItems.length === 0) return;
    activeIndex = (index + visibleItems.length) % visibleItems.length;

    const item = visibleItems[activeIndex];
    const img = item.querySelector('img');
    const caption = item.getAttribute('data-caption') || item.getAttribute('data-title') || img?.getAttribute('alt') || 'The Glass House Estate';

    if (lightboxImg && img) lightboxImg.src = item.getAttribute('data-src') || img.src;
    if (lightboxCaption) lightboxCaption.textContent = caption;

    lightboxModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    if (!lightboxModal) return;
    lightboxModal.classList.remove('active');
    document.body.style.overflow = '';
  }

  function nextImage() {
    openLightbox(activeIndex + 1);
  }

  function prevImage() {
    openLightbox(activeIndex - 1);
  }

  galleryItems.forEach(item => {
    item.addEventListener('click', () => {
      const idx = visibleItems.indexOf(item);
      if (idx !== -1) openLightbox(idx);
    });
  });

  if (btnClose) btnClose.addEventListener('click', closeLightbox);
  if (btnNext) btnNext.addEventListener('click', nextImage);
  if (btnPrev) btnPrev.addEventListener('click', prevImage);

  // Close when clicking modal backdrop
  if (lightboxModal) {
    lightboxModal.addEventListener('click', (e) => {
      if (e.target === lightboxModal) closeLightbox();
    });
  }

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (!lightboxModal || !lightboxModal.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') nextImage();
    if (e.key === 'ArrowLeft') prevImage();
  });
});
