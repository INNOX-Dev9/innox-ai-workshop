/* ===== Client sign-in (Supabase Auth) — popup modal version =====
   The URL and publishable key are meant to be public.
   Never put a service_role / secret key or a Google Client Secret here. */
(function () {
  'use strict';
  var URL_ = 'https://iztohuhemohemhzxhjgx.supabase.co';
  var KEY = 'sb_publishable_4MCwWavhJtFoQ2EdVykFSw_oRooY4Kb';

  var navRow = document.querySelector('.nav .nav-row');
  if (!navRow) return;

  /* Trigger button, placed in the nav next to the menu toggle */
  var trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'login-trigger';
  trigger.textContent = 'Client sign-in';
  navRow.appendChild(trigger);

  /* Modal markup */
  var overlay = document.createElement('div');
  overlay.className = 'auth-overlay';
  overlay.innerHTML =
    '<div class="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">' +
      '<button type="button" class="auth-close" aria-label="Close">&times;</button>' +
      '<p class="eyebrow">Client sign-in</p>' +
      '<h3 id="auth-title">Sign in to INNOX</h3>' +
      '<p class="auth-status" role="status">Choose a way to continue.</p>' +
      '<div class="auth-options">' +
        '<button type="button" class="login-btn google full">Continue with Google</button>' +
        '<button type="button" class="login-btn email full" disabled title="Email sign-in is not supported yet">Continue with email<small>Not supported yet</small></button>' +
      '</div>' +
      '<button type="button" class="auth-signout" hidden>Sign out</button>' +
    '</div>';
  document.body.appendChild(overlay);

  var modal = overlay.querySelector('.auth-modal');
  var statusEl = overlay.querySelector('.auth-status');
  var googleBtn = overlay.querySelector('.login-btn.google');
  var emailBtn = overlay.querySelector('.login-btn.email');
  var closeBtn = overlay.querySelector('.auth-close');
  var signOutBtn = overlay.querySelector('.auth-signout');

  function openModal() { overlay.classList.add('open'); document.body.style.overflow = 'hidden'; }
  function closeModal() { overlay.classList.remove('open'); document.body.style.overflow = ''; }

  trigger.addEventListener('click', openModal);
  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal(); });

  emailBtn.addEventListener('click', function () {
    statusEl.textContent = 'Email sign-in is not supported yet.';
  });

  if (!window.supabase) {            /* library blocked or offline */
    googleBtn.addEventListener('click', function () { statusEl.textContent = 'Sign-in could not load. Check your internet and reload.'; });
    return;
  }
  var sb = window.supabase.createClient(URL_, KEY, { auth: { flowType: 'pkce' } });
  var user = null;

  function show(session) {
    user = session ? session.user : null;
    if (user) {
      var name = (user.user_metadata && user.user_metadata.full_name) || user.email;
      trigger.textContent = 'Signed in: ' + String(name).split(' ')[0];
      statusEl.textContent = 'Signed in as ' + String(name).split(' ')[0] + '.';
      googleBtn.hidden = true;
      emailBtn.hidden = true;
      signOutBtn.hidden = false;
    } else {
      trigger.textContent = 'Client sign-in';
      statusEl.textContent = 'Choose a way to continue.';
      googleBtn.hidden = false;
      emailBtn.hidden = false;
      signOutBtn.hidden = true;
    }
  }
  sb.auth.onAuthStateChange(function (event, session) { show(session); });

  signOutBtn.addEventListener('click', function () { sb.auth.signOut(); });

  googleBtn.addEventListener('click', function () {
    googleBtn.disabled = true;
    /* Ask first whether Google sign-in is switched on, so nobody lands on an error page */
    fetch(URL_ + '/auth/v1/settings', { headers: { apikey: KEY } })
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (s) {
        if (!s.external || !s.external.google) { statusEl.textContent = 'Google sign-in opens very soon.'; googleBtn.disabled = false; return; }
        return sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } })
          .then(function (res) { if (res.error) throw res.error; });
      })
      .catch(function () { statusEl.textContent = 'Sign-in failed. Please try again.'; googleBtn.disabled = false; });
  });
  /* Coming back with the phone's Back button must not leave the button stuck */
  window.addEventListener('pageshow', function () { googleBtn.disabled = false; });
})();
