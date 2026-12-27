/* ===== Innox FAQ bot =====
   Free, no API key, no external calls: matches visitor questions against
   keywords tied to real content already on this site, and falls back to
   the contact form for anything it can't answer. Nothing here is AI in
   the "calls a model" sense — it's a rule-based assistant, labeled as such. */
(function () {
  'use strict';

  var KB = [
    {
      kw: ['price', 'pricing', 'cost', 'how much', 'rate', 'charge', 'budget', 'quote'],
      a: "There's no flat rate — every project is scoped first, then priced in writing before work starts. You can get a custom quote from the Contact page."
    },
    {
      kw: ['ai', 'automation', 'automate', 'workflow', 'chatbot', 'bot'],
      a: 'AI & Automation means connecting the tools you already use so routine steps happen on their own — e.g. a signup automatically creating a record and sending a notification — plus AI for things like summarizing or sorting messages. See the "A Closer Look" section on the homepage for specifics.'
    },
    {
      kw: ['website', 'web dev', 'web app', 'landing page', 'dashboard', 'build a site', 'app'],
      a: 'Website development covers landing/business sites, web apps with logins or dashboards, and API integrations — built from scratch, not a page-builder template.'
    },
    {
      kw: ['time', 'timeline', 'long', 'deadline', 'how fast', 'turnaround'],
      a: 'Timeline depends on scope — a simple site is quicker than a multi-integration automation system. It gets agreed during the Discover/Plan steps before work starts.'
    },
    {
      kw: ['contract', 'agreement', 'legal', 'terms'],
      a: "Yes, scope/timeline/price are agreed in writing before work begins. The site's own Terms are on the Policies page."
    },
    {
      kw: ['contact', 'reach', 'email', 'talk', 'call', 'message', 'enquire', 'inquiry'],
      a: 'Best way is the contact form on the Contact page, or email innoxedits@gmail.com directly.'
    },
    {
      kw: ['digital product', 'template', 'templates'],
      a: "Digital Products (reusable templates/tools) is listed as 'in development' — not available yet."
    },
    {
      kw: ['demo', 'real', 'fake', 'this site', 'this website'],
      a: 'This site is a demo built for freelance client presentations — and it also doubles as a real example of the website-development work on offer.'
    },
    {
      kw: ['who', 'about', 'innox', 'studio', 'company'],
      a: 'Innox is an independent technology studio doing AI automation and website development for small businesses and founders. More on the About page.'
    },
    {
      kw: ['hi', 'hello', 'hey'],
      a: "Hey! I can answer questions about pricing, AI automation, web development, timelines or how to get in touch. What would you like to know?"
    }
  ];

  var FALLBACK = "I'm a simple FAQ bot, not a full AI — I didn't catch that one. Try asking about pricing, AI automation, web development or timelines, or use the Contact page for anything specific.";

  function reply(text) {
    var msg = text.toLowerCase();
    var best = null, bestScore = 0;
    for (var i = 0; i < KB.length; i++) {
      var score = 0;
      for (var j = 0; j < KB[i].kw.length; j++) {
        if (msg.indexOf(KB[i].kw[j]) !== -1) score++;
      }
      if (score > bestScore) { bestScore = score; best = KB[i]; }
    }
    return best ? best.a : FALLBACK;
  }

  /* ---- Widget UI ---- */
  var toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'chatbot-toggle';
  toggle.setAttribute('aria-label', 'Open chat assistant');
  toggle.innerHTML = '<span class="chatbot-toggle-icon">💬</span>';
  document.body.appendChild(toggle);

  var panel = document.createElement('div');
  panel.className = 'chatbot-panel';
  panel.innerHTML =
    '<div class="chatbot-head">' +
      '<div><strong>Innox Assistant</strong><span>Instant answers — not a live human</span></div>' +
      '<button type="button" class="chatbot-close" aria-label="Close chat">&times;</button>' +
    '</div>' +
    '<div class="chatbot-body" id="chatbot-body"></div>' +
    '<form class="chatbot-input" id="chatbot-form">' +
      '<input type="text" id="chatbot-text" placeholder="Ask about pricing, AI automation…" maxlength="300" autocomplete="off">' +
      '<button type="submit" aria-label="Send">&rarr;</button>' +
    '</form>';
  document.body.appendChild(panel);

  var body = panel.querySelector('#chatbot-body');
  var form = panel.querySelector('#chatbot-form');
  var input = panel.querySelector('#chatbot-text');
  var closeBtn = panel.querySelector('.chatbot-close');

  function addMsg(text, who) {
    var row = document.createElement('div');
    row.className = 'chatbot-msg ' + who;
    row.textContent = text;
    body.appendChild(row);
    body.scrollTop = body.scrollHeight;
  }

  var greeted = false;
  function openPanel() {
    panel.classList.add('open');
    toggle.classList.add('hide');
    if (!greeted) {
      addMsg("Hi! I'm a simple FAQ assistant for Innox — ask me about pricing, AI automation, web development, timelines or how to get in touch.", 'bot');
      greeted = true;
    }
    input.focus();
  }
  function closePanel() {
    panel.classList.remove('open');
    toggle.classList.remove('hide');
  }

  toggle.addEventListener('click', openPanel);
  closeBtn.addEventListener('click', closePanel);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    addMsg(text, 'user');
    input.value = '';
    setTimeout(function () { addMsg(reply(text), 'bot'); }, 350);
  });
})();
