/* ===== Client sign-in (Supabase Auth) =====
   The URL and publishable key are meant to be public.
   Never put a service_role / secret key or a Google Client Secret here. */
(function () {
  'use strict';
  var URL_ = 'https://iztohuhemohemhzxhjgx.supabase.co';
  var KEY = 'sb_publishable_4MCwWavhJtFoQ2EdVykFSw_oRooY4Kb';

  var header = document.querySelector('.nav');
  if (!header) return;
  var bar = document.createElement('div');
  bar.className = 'login-bar';
  bar.innerHTML = '<div class="wrap login-row"><span class="login-text" role="status">Client sign-in</span>' +
    '<button type="button" class="login-btn email" disabled title="Email sign-in is not supported yet">Continue with email</button>' +
    '<button type="button" class="login-btn google">Continue with Google</button></div>';
  header.insertBefore(bar, header.firstChild);
  var text = bar.querySelector('.login-text');
  var emailBtn = bar.querySelector('.login-btn.email');
  var btn = bar.querySelector('.login-btn.google');

  emailBtn.addEventListener('click', function () { text.textContent = 'Email sign-in is not supported yet.'; });

  if (!window.supabase) {            /* library blocked or offline */
    btn.addEventListener('click', function () { text.textContent = 'Sign-in could not load. Check your internet and reload.'; });
    return;
  }
  var sb = window.supabase.createClient(URL_, KEY, { auth: { flowType: 'pkce' } });
  var user = null;

  function show(session) {
    user = session ? session.user : null;
    if (user) {
      var name = (user.user_metadata && user.user_metadata.full_name) || user.email;
      text.textContent = 'Signed in as ' + String(name).split(' ')[0];
      btn.textContent = 'Sign out';
    } else {
      text.textContent = 'Client sign-in';
      btn.textContent = 'Continue with Google';
    }
  }
  sb.auth.onAuthStateChange(function (event, session) { show(session); });

  btn.addEventListener('click', function () {
    if (user) { sb.auth.signOut(); return; }
    btn.disabled = true;
    /* Ask first whether Google sign-in is switched on, so nobody lands on an error page */
    fetch(URL_ + '/auth/v1/settings', { headers: { apikey: KEY } })
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (s) {
        if (!s.external || !s.external.google) { text.textContent = 'Google sign-in opens very soon.'; btn.disabled = false; return; }
        return sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } })
          .then(function (res) { if (res.error) throw res.error; });
      })
      .catch(function () { text.textContent = 'Sign-in failed. Please try again.'; btn.disabled = false; });
  });
  /* Coming back with the phone's Back button must not leave the button stuck */
  window.addEventListener('pageshow', function () { btn.disabled = false; });
})();
