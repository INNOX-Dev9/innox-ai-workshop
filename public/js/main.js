/* ===== INOX AI WORKSHOP — small vanilla JS ===== */
(function () {
  'use strict';

  /* 1. Mobile menu */
  var btn = document.querySelector('.menu-btn');
  var menu = document.getElementById('menu');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  btn.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); btn.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav')) setMenu(false);
  });

  /* 2. Reveal sections as they scroll into view */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); reveal.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) { reveal.observe(el); });

    /* 3. Highlight the current section in the menu (home page only) */
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        menu.querySelectorAll('a').forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main > section[id]').forEach(function (s) { spy.observe(s); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* 4. Brand assets: used only if you add the files to /assets */
  var hero = document.querySelector('.hero');
  if (hero) {
    var bg = new Image();
    bg.onload = function () {
      hero.style.setProperty('--bg', 'url("' + bg.src + '")');
      hero.classList.add('has-bg');
    };
    bg.src = 'assets/background.jpg';
  }

  /* 5. "Back to top": glide up on whichever page you are on */
  document.querySelectorAll('.footer-row a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      a.blur();
    });
  });

  /* 6. Vault: "View Details" pop-up, filled from the card's data- attributes */
  var box = document.getElementById('details');
  if (box) {
    document.querySelectorAll('[data-details]').forEach(function (b) {
      b.addEventListener('click', function () {
        box.querySelectorAll('[data-d]').forEach(function (el) {
          el.textContent = b.getAttribute('data-' + el.getAttribute('data-d'));
        });
        box.showModal();
      });
    });
  }

  /* 7. Shorts: play inside the page on a hosted site; otherwise the link opens YouTube */
  if (location.protocol.indexOf('http') === 0) {
    document.querySelectorAll('a[data-yt]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var frame = document.createElement('iframe');
        frame.src = 'https://www.youtube-nocookie.com/embed/' + link.getAttribute('data-yt') + '?autoplay=1&playsinline=1';
        frame.title = 'INNOX3D demo video';
        frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        frame.className = 'short';
        link.replaceWith(frame);
      });
    });
  }

  /* 8. Only one demo video plays at a time */
  document.addEventListener('play', function (e) {
    document.querySelectorAll('video').forEach(function (v) { if (v !== e.target) v.pause(); });
  }, true);
  window.addEventListener('hashchange', function () {
    document.querySelectorAll('video').forEach(function (v) { v.pause(); });
  });

  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();

/* ===== Demo checkout: no field is editable; clicking Pay only shows a message ===== */
(function () {
  const dialog = document.getElementById('checkout');
  if (!dialog) return;
  const plan = dialog.querySelector('[data-co="plan"]');
  const price = dialog.querySelector('[data-co="price"]');
  const result = document.getElementById('co-result');
  const pay = document.getElementById('co-pay');
  document.querySelectorAll('.buy-demo').forEach((btn) => btn.addEventListener('click', () => {
    plan.textContent = btn.dataset.plan || '';
    price.textContent = btn.dataset.price || '';
    result.hidden = true;
    dialog.showModal();
  }));
  pay.addEventListener('click', () => { result.hidden = false; });
  dialog.addEventListener('close', () => { result.hidden = true; });
})();
