/* Innox site behaviour: nav menu, scroll reveal, footer year, enquiry form */
(function () {
  'use strict';

  // Mobile menu
  const btn = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  if (btn && menu) {
    btn.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
      menu.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }));
  }

  // Scroll reveal (staggered within each group)
  const items = document.querySelectorAll('[data-reveal]');
  if (items.length && 'IntersectionObserver' in window) {
    const groups = new Map();
    items.forEach((el) => {
      const parent = el.parentElement;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(el);
    });
    groups.forEach((group) => {
      group.forEach((el, i) => { el.style.transitionDelay = `${Math.min(i * 70, 280)}ms`; });
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('in'));
  }

  // Footer year
  document.querySelectorAll('#year').forEach((el) => { el.textContent = new Date().getFullYear(); });

  // Enquiry form (Formspree) — graceful error if not configured yet
  const form = document.getElementById('enquiry');
  if (form) {
    const result = document.getElementById('enquiry-result');
    const submit = document.getElementById('enquiry-submit');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Live automation demo: every submission also fires straight into
      // Discord via the site's own Worker, independent of Formspree.
      fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      }).catch(() => {});

      if (form.action.includes('YOUR_FORM_ID')) {
        result.textContent = 'This form is not connected yet. Please email innoxedits@gmail.com instead.';
        result.className = 'form-result err';
        return;
      }
      submit.disabled = true;
      result.className = '';
      result.textContent = '';
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (res.ok) {
          result.textContent = "Thanks — your enquiry was sent. We'll reply by email soon.";
          result.className = 'form-result ok';
          form.reset();
        } else {
          result.textContent = 'Something went wrong sending this. Please try again or email us directly.';
          result.className = 'form-result err';
        }
      } catch {
        result.textContent = 'Could not reach the form service. Please try again or email us directly.';
        result.className = 'form-result err';
      } finally {
        submit.disabled = false;
      }
    });
  }
})();
