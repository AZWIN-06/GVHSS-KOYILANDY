(function () {
  // CSP-safe graceful fallback for missing uploaded images (e.g. wiped ephemeral disk)
  function applyImageFallback(img) {
    if (!img || img.dataset.fallbackApplied === '1') return;
    const fallback = img.getAttribute('data-fallback-src');
    if (!fallback || img.getAttribute('src') === fallback) return;
    img.dataset.fallbackApplied = '1';
    img.src = fallback;
  }

  document.addEventListener(
    'error',
    (e) => {
      const target = e.target;
      if (target && target.tagName === 'IMG' && target.hasAttribute('data-fallback-src')) {
        applyImageFallback(target);
      }
    },
    true
  );

  document.querySelectorAll('img[data-fallback-src]').forEach((img) => {
    if (img.complete && img.naturalWidth === 0) {
      applyImageFallback(img);
    }
  });

  // Legacy mobile navbar toggle (faculty / student navbars)
  const navToggle = document.querySelector('[data-nav-toggle]');
  const navLinks = document.querySelector('[data-nav-links]');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      navLinks.classList.toggle('open');
    });
  }

  // 3-line menu dropdown toggle (desktop + mobile for public & admin navbars)
  document.querySelectorAll('[data-nav-menu]').forEach((wrap) => {
    const btn = wrap.querySelector('[data-nav-menu-btn]');
    const dropdown = wrap.querySelector('[data-nav-dropdown]');
    if (!btn || !dropdown) return;

    const closeMenu = () => {
      dropdown.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    };

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !dropdown.classList.contains('open');
      document.querySelectorAll('[data-nav-dropdown].open').forEach((d) => d.classList.remove('open'));
      document.querySelectorAll('[data-nav-menu-btn][aria-expanded="true"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
      if (willOpen) {
        dropdown.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });

    dropdown.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        closeMenu();
      }
    });

    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target)) closeMenu();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
  });

  // Officials Admin form: toggle photo requirement based on "Key Role" checkbox
  document.querySelectorAll('[data-official-photo-toggle]').forEach((checkbox) => {
    const targetName = checkbox.getAttribute('data-official-photo-toggle');
    const form = checkbox.closest('form');
    const fileInput = form ? form.querySelector(`input[name="${targetName}"]`) : null;
    const reqStar = form ? form.querySelector('[data-photo-req-star]') : null;
    if (!fileInput) return;
    const sync = () => {
      const isKey = checkbox.checked;
      fileInput.required = isKey;
      if (reqStar) reqStar.style.display = isKey ? 'inline' : 'none';
    };
    checkbox.addEventListener('change', sync);
    sync();
  });

  // Dismissible flash alerts
  document.querySelectorAll('[data-dismiss="alert"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const alert = btn.closest('.alert');
      if (alert) alert.remove();
    });
  });

  // Loop-free Back button stack using sessionStorage.
  // Steps cleanly back through visited pages and ends on the Home main page (/).
  (function initBackNavigation() {
    const STACK_KEY = 'gvhss_nav_stack';
    const GOING_BACK_KEY = 'gvhss_going_back';
    const MAX_STACK = 30;
    const currentUrl = window.location.pathname + window.location.search;
    const isGoingBack = sessionStorage.getItem(GOING_BACK_KEY) === '1';
    sessionStorage.removeItem(GOING_BACK_KEY);

    function readStack() {
      try {
        const parsed = JSON.parse(sessionStorage.getItem(STACK_KEY) || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch (err) {
        return [];
      }
    }

    function writeStack(arr) {
      try {
        sessionStorage.setItem(STACK_KEY, JSON.stringify(arr.slice(-MAX_STACK)));
      } catch (err) {
        // Ignore storage quota errors
      }
    }

    let stack = readStack();

    if (window.location.pathname === '/') {
      stack = ['/'];
    } else if (isGoingBack) {
      // Ensure current page is the top of the stack after popping back
      const idx = stack.lastIndexOf(currentUrl);
      if (idx !== -1) {
        stack = stack.slice(0, idx + 1);
      } else {
        stack.push(currentUrl);
      }
    } else if (!window.location.pathname.endsWith('/logout')) {
      if (stack.length === 0) {
        stack.push('/');
      }
      // Remove any earlier occurrence so revisiting never creates back-button loops
      stack = stack.filter((url) => url !== currentUrl);
      stack.push(currentUrl);
    }

    writeStack(stack);

    document.querySelectorAll('[data-go-back]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const currentStack = readStack();
        // Pop current page if it is at the top
        if (currentStack.length > 0 && currentStack[currentStack.length - 1] === currentUrl) {
          currentStack.pop();
        }
        // Pick the previous unique page, or fall back cleanly to '/'
        const target = currentStack.length > 0 ? currentStack[currentStack.length - 1] : '/';
        writeStack(currentStack);
        sessionStorage.setItem(GOING_BACK_KEY, '1');
        window.location.href = target;
      });
    });
  })();

  // Password show/hide eye icon toggle
  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-toggle-password');
      const input = document.getElementById(targetId);
      if (!input) return;
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      const eye = btn.querySelector('.icon-eye');
      const eyeOff = btn.querySelector('.icon-eye-off');
      if (eye) eye.hidden = isHidden;
      if (eyeOff) eyeOff.hidden = !isHidden;
      btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    });
  });

  // Auto-sliding mini carousels on multi-photo facility cards (Home & Facilities pages)
  document.querySelectorAll('[data-mini-slider]').forEach((slider) => {
    const slides = Array.from(slider.querySelectorAll('.mini-slide'));
    const dots = Array.from(slider.querySelectorAll('.mini-slider-dot'));
    if (slides.length <= 1) return;
    let current = 0;
    let timer = null;

    const show = (index) => {
      slides[current].classList.remove('active');
      if (dots[current]) dots[current].classList.remove('active');
      current = (index + slides.length) % slides.length;
      slides[current].classList.add('active');
      if (dots[current]) dots[current].classList.add('active');
    };

    const start = () => {
      stop();
      timer = window.setInterval(() => show(current + 1), 3500);
    };

    const stop = () => {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', start);
    start();
  });

  // Facility detail single-image slider (auto-slide + manual arrows & dots, no thumbnail strip)
  const detailSlider = document.querySelector('[data-detail-slider]');
  if (detailSlider) {
    let images = [];
    try {
      images = JSON.parse(detailSlider.getAttribute('data-gallery-images') || '[]');
    } catch (err) {
      images = [];
    }
    const mainImg = detailSlider.querySelector('[data-gallery-main-img]');
    const mainLink = detailSlider.querySelector('[data-gallery-main-link]');
    const openBtn = document.querySelector('[data-gallery-open-btn]');
    const prevBtn = detailSlider.querySelector('[data-detail-prev]');
    const nextBtn = detailSlider.querySelector('[data-detail-next]');
    const counter = detailSlider.querySelector('[data-detail-counter]');
    const dots = Array.from(detailSlider.querySelectorAll('[data-detail-dot]'));
    let idx = 0;
    let timer = null;

    const activate = (nextIdx) => {
      if (images.length === 0) return;
      idx = (nextIdx + images.length) % images.length;
      const url = images[idx];
      if (!url) return;
      if (mainImg) mainImg.src = url;
      if (mainLink) mainLink.href = url;
      if (openBtn) openBtn.href = url;
      if (counter) counter.textContent = `${idx + 1} / ${images.length}`;
      dots.forEach((d, i) => d.classList.toggle('active', i === idx));
    };

    const startAuto = () => {
      if (images.length <= 1) return;
      stopAuto();
      timer = window.setInterval(() => activate(idx + 1), 4000);
    };

    const stopAuto = () => {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        activate(i);
        startAuto();
      });
    });

    if (prevBtn) prevBtn.addEventListener('click', () => { activate(idx - 1); startAuto(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { activate(idx + 1); startAuto(); });
    detailSlider.addEventListener('mouseenter', stopAuto);
    detailSlider.addEventListener('mouseleave', startAuto);
    startAuto();
  }

  // Delete / destructive action confirmation
  document.querySelectorAll('form[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      const message = form.getAttribute('data-confirm') || 'Are you sure?';
      if (!window.confirm(message)) {
        e.preventDefault();
      }
    });
  });

  // Home page hero carousel
  const carousel = document.querySelector('[data-carousel]');
  if (carousel) {
    const slides = Array.from(carousel.querySelectorAll('.carousel-slide'));
    const dots = Array.from(carousel.querySelectorAll('.carousel-dot'));
    const prevBtn = carousel.querySelector('.carousel-prev');
    const nextBtn = carousel.querySelector('.carousel-next');
    let current = 0;
    let timer = null;

    function goTo(index) {
      if (slides.length === 0) return;
      slides[current].classList.remove('active');
      if (dots[current]) dots[current].classList.remove('active');
      current = (index + slides.length) % slides.length;
      slides[current].classList.add('active');
      if (dots[current]) dots[current].classList.add('active');
    }

    function startAuto() {
      if (slides.length <= 1) return;
      stopAuto();
      timer = window.setInterval(() => goTo(current + 1), 5500);
    }

    function stopAuto() {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    if (prevBtn) prevBtn.addEventListener('click', () => { goTo(current - 1); startAuto(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { goTo(current + 1); startAuto(); });
    dots.forEach((dot, idx) => {
      dot.addEventListener('click', () => { goTo(idx); startAuto(); });
    });

    carousel.addEventListener('mouseenter', stopAuto);
    carousel.addEventListener('mouseleave', startAuto);
    startAuto();
  }

  // Change request form: preview current value dynamically
  const fieldSelect = document.querySelector('[data-request-field]');
  const currentValueBox = document.querySelector('[data-current-value]');
  if (fieldSelect && currentValueBox) {
    let map = {};
    try {
      map = JSON.parse(fieldSelect.getAttribute('data-current-map') || '{}');
    } catch (err) {
      map = {};
    }
    const updateCurrent = () => {
      const key = fieldSelect.value;
      currentValueBox.value = key ? (map[key] || '(Not set)') : '';
    };
    fieldSelect.addEventListener('change', updateCurrent);
    updateCurrent();
  }

  // Attendance bulk actions (mark all present/absent)
  document.querySelectorAll('[data-mark-all]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const status = btn.getAttribute('data-mark-all');
      document.querySelectorAll(`input[type="radio"][value="${status}"]`).forEach((radio) => {
        radio.checked = true;
      });
    });
  });

  // Timetable period auto-fill start/end times
  const periodSelect = document.querySelector('[data-period-select]');
  const startInput = document.querySelector('[data-period-start]');
  const endInput = document.querySelector('[data-period-end]');
  if (periodSelect && startInput && endInput) {
    periodSelect.addEventListener('change', () => {
      const opt = periodSelect.options[periodSelect.selectedIndex];
      if (!opt) return;
      const start = opt.getAttribute('data-start');
      const end = opt.getAttribute('data-end');
      if (start) startInput.value = start;
      if (end) endInput.value = end;
    });
  }
})();
