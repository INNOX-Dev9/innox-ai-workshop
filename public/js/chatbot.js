/* ===== Innox FAQ bot =====
   Free, no API key, no external calls: matches visitor questions against
   keywords tied to real content already on this site, and falls back to
   the contact form for anything it can't answer. Nothing here is AI in
   the "calls a model" sense — it's a rule-based assistant, labeled as such. */
(function () {
  'use strict';

  var KB = [
    /* --- Bot identity (distinct from "who is Innox the company") --- */
    {
      kw: ['who are you', 'what are you', 'are you a bot', 'are you a human', 'are you ai', 'are you real', 'r u a bot', 'r u human'],
      a: [
        "I'm the Innox Assistant — a simple rule-based FAQ bot built into this site, not a live person and not a general AI model. I can answer questions about pricing, services, timelines and contact — ask away.",
        "Just a FAQ bot, built by Innox to answer common questions on this site instantly. For anything I can't handle, the Contact page reaches an actual human."
      ]
    },
    {
      kw: ['your name', 'what do they call you', 'what should i call you'],
      a: "I don't have a name beyond 'Innox Assistant' — I'm just the FAQ widget on this site."
    },

    /* --- Pricing --- */
    {
      kw: ['price', 'pricing', 'cost', 'how much', 'rate', 'charge', 'budget', 'quote', 'expensive', 'cheap', 'afford'],
      a: [
        "There's no flat rate — every project is scoped first, then priced in writing before work starts. You can get a custom quote from the Contact page.",
        "Pricing depends on scope, so there's no fixed number here. Tell us what you need on the Contact page and you'll get a real quote back."
      ]
    },
    {
      kw: ['payment', 'pay', 'invoice', 'upfront', 'deposit', 'installment'],
      a: 'Payment terms (deposit, milestones, full amount) are agreed in the written project agreement before work starts — it varies by project size.'
    },
    {
      kw: ['refund', 'money back', 'cancel', 'cancellation'],
      a: "This site doesn't take payments directly, so there's nothing to refund here. Refund terms for an actual project are set in that project's own written agreement — see the Policies page."
    },

    /* --- AI & Automation --- */
    {
      kw: ['ai', 'automation', 'automate', 'workflow', 'integrate', 'integration', 'zapier', 'api connect'],
      a: 'AI & Automation means connecting the tools you already use so routine steps happen on their own — e.g. a signup automatically creating a record and sending a notification — plus AI for things like summarizing or sorting messages. See the "A Closer Look" section on the homepage for specifics.'
    },
    {
      kw: ['chatbot', 'bot like you', 'build me a bot', 'customer service bot'],
      a: "Yes, building bots like this one is part of the AI & Automation work — rule-based FAQ bots, or AI-assisted ones depending on the need and budget."
    },
    {
      kw: ['chatgpt', 'gpt', 'openai', 'llm', 'language model'],
      a: "This particular bot doesn't call ChatGPT or any paid AI model — it's a free, rule-based matcher, so it never racks up API costs. A real LLM-powered assistant can be built as a project if that's what you need."
    },

    /* --- Website / app development --- */
    {
      kw: ['website', 'web dev', 'web app', 'landing page', 'dashboard', 'build a site', 'build an app', 'portal'],
      a: 'Website development covers landing/business sites, web apps with logins or dashboards, and API integrations — built from scratch, not a page-builder template.'
    },
    {
      kw: ['mobile app', 'android app', 'ios app', 'iphone app', 'flutter', 'react native'],
      a: "The core focus right now is web — websites and web apps. Mobile app builds can be discussed on a case-by-case basis through the Contact page."
    },
    {
      kw: ['ecommerce', 'e-commerce', 'online store', 'shopify', 'sell online'],
      a: "Online stores fall under website development — tell us what you're selling and how on the Contact page and we'll scope it."
    },
    {
      kw: ['logo', 'branding', 'graphic design', 'design only'],
      a: "The current focus is AI automation and website development, not standalone logo/branding design — happy to discuss on the Contact page if it's part of a larger project though."
    },
    {
      kw: ['seo', 'search engine', 'rank on google'],
      a: "Sites are built fast and clean, which helps SEO, but dedicated SEO/marketing campaigns aren't the core service — ask on the Contact page if you need that alongside a build."
    },
    {
      kw: ['hosting', 'domain', 'deploy', 'where is it hosted'],
      a: "Hosting/deployment is handled as part of a project (this very site runs on Cloudflare) — specifics depend on what's being built."
    },
    {
      kw: ['tech stack', 'what language', 'programming language', 'framework', 'technology used'],
      a: "It depends on the project — this site itself is plain HTML/CSS/JS on a Cloudflare Worker, no framework bloat. The right stack is picked per project, not a one-size-fits-all template."
    },

    /* --- Digital products --- */
    {
      kw: ['digital product', 'template', 'templates', 'saas', 'reusable tool'],
      a: "Digital Products (reusable templates/tools) is listed as 'in development' — not available yet."
    },

    /* --- Process / timeline / trust --- */
    {
      kw: ['time', 'timeline', 'long', 'deadline', 'how fast', 'turnaround', 'eta'],
      a: 'Timeline depends on scope — a simple site is quicker than a multi-integration automation system. It gets agreed during the Discover/Plan steps before work starts.'
    },
    {
      kw: ['process', 'how do you work', 'steps', 'how it works'],
      a: 'Every project runs through six steps: Discover, Plan, Design, Develop, Test, Deliver — shown on the homepage.'
    },
    {
      kw: ['contract', 'agreement', 'legal', 'terms'],
      a: "Yes, scope/timeline/price are agreed in writing before work begins. The site's own Terms are on the Policies page."
    },
    {
      kw: ['own the code', 'source code', 'ownership', 'who owns', 'license', 'ip rights'],
      a: "You do. Full source-code ownership transfers to the client once the final payment clears — no licensing restrictions, no lock-in."
    },
    {
      kw: ['team', 'how many people', 'employees', 'agency', 'outsource'],
      a: "Innox is run by one person, not an agency — no account managers, no outsourced pipeline. You talk directly to whoever builds your project."
    },
    {
      kw: ['experience', 'how long', 'years', 'track record', 'portfolio', 'past work', 'previous clients', 'examples'],
      a: "This website itself is the clearest example of the work — built from scratch, with a live working automation (the Contact form → Discord integration). See the FAQ on the homepage for more."
    },
    {
      kw: ['trust', 'legit', 'scam', 'reliable', 'safe to hire'],
      a: "Fair question for any freelancer. What's real here: a written contract before work starts, fixed-scope pricing, full code ownership on final payment, and direct communication with no middlemen."
    },
    {
      kw: ['support', 'after launch', 'bug fix', 'maintenance'],
      a: "Post-launch support terms are discussed and agreed as part of each project's written agreement — ask about it on the Contact page."
    },
    {
      kw: ['revision', 'changes', 'edits after'],
      a: "Revision rounds are agreed upfront per project in the written scope — ask on the Contact page what's included for your project size."
    },
    {
      kw: ['international', 'outside india', 'remote client', 'timezone', 'different country'],
      a: "Remote clients are fine — communication happens over email/Discord regardless of timezone."
    },

    /* --- Site / meta --- */
    {
      kw: ['demo', 'is this real', 'fake', 'this site', 'this website', 'actual site'],
      a: 'This site is a demo built for freelance client presentations — and it also doubles as a real example of the website-development work on offer.'
    },
    {
      kw: ['discord', 'automation example', 'webhook', 'live automation'],
      a: "Yes — this site's Contact form is wired to a real automation: every submission is instantly forwarded to a Discord channel. It's a working example, not a mockup."
    },
    {
      kw: ['who', 'about', 'innox', 'studio', 'company', 'what is innox'],
      a: 'Innox is an independent technology studio doing AI automation and website development for small businesses and founders. More on the About page.'
    },
    {
      kw: ['privacy', 'data', 'my information', 'gdpr'],
      a: "See the Privacy Policy on the Policies page — it covers what's collected via sign-in, the contact form, and this site's automation."
    },

    /* --- Contact --- */
    {
      kw: ['contact', 'reach', 'email', 'talk', 'call', 'message', 'enquire', 'inquiry', 'get in touch', 'hire you', 'start a project'],
      a: 'Best way is the contact form on the Contact page, or email innoxedits@gmail.com directly.'
    },

    /* --- Small talk --- */
    {
      kw: ['hi', 'hello', 'hey', 'yo', 'sup'],
      a: [
        "Hey! I can answer questions about pricing, AI automation, web development, timelines or how to get in touch. What would you like to know?",
        "Hello! Ask me anything about Innox's services, pricing or process."
      ]
    },
    {
      kw: ['how are you', 'how r u', 'hows it going'],
      a: "I'm just a script, so no feelings to report — but ready to answer questions about Innox. What do you need?"
    },
    {
      kw: ['thank', 'thanks', 'thx', 'appreciate it'],
      a: ["You're welcome! Anything else you want to ask?", "Anytime — happy to help with anything else."]
    },
    {
      kw: ['bye', 'goodbye', 'see you', 'later'],
      a: "Take care! You can always reopen this chat, or use the Contact page if you'd like to start something."
    },
    {
      kw: ['joke', 'funny', 'make me laugh'],
      a: "I'm a FAQ bot, not a comedian — but here's one: why do automations never get tired? They never clock in."
    },
    {
      kw: ['love you', 'marry me', 'are you single'],
      a: "I'm a FAQ widget, so I'll stay focused on answering questions about Innox's services."
    }
  ];

  var FALLBACK = [
    "I'm a simple FAQ bot, not a full AI — I didn't catch that one. Try asking about pricing, AI automation, web development or timelines, or use the Contact page for anything specific.",
    "That one's outside what I can match. Try rephrasing, or ask about pricing, services, timelines, code ownership or contact details."
  ];

  function pick(v) { return Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v; }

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
    return best ? pick(best.a) : pick(FALLBACK);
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
