// INNOX Discord bot (Cloudflare Worker). Secrets live in Worker settings, never in this file:
// DISCORD_PUBLIC_KEY, DISCORD_TOKEN, APP_ID, GUILD_ID
const SITE = 'https://innox-ai-workshop.innoxedits.workers.dev';
const VIEW = 1024n, SEND = 2048n, HISTORY = 65536n, CONNECT = 1048576n;
const TALK = VIEW | SEND | HISTORY;

// name, colour, permissions, shown separately (top to bottom)
const ROLES = [
  ['Owner', 0xf1c40f, 0n, true], ['Admin', 0xe74c3c, 0n, true],
  ['Moderator', 0x2ecc71, 8192n | (1n << 40n), true], ['YouTuber', 0xff0000, 0n, true],
  ['Friend', 0x9b59b6, 0n, true], ['VIP Member', 0x2f7bff, 0n, true],
  ['Premium Buyer', 0x00d1ff, 0n, true], ['Supporter', 0xff73fa, 0n, true],
  ['Creator', 0xe67e22, 0n, false], ['Beta Tester', 0x1abc9c, 0n, false],
  ['Updates', 0xbfe0ff, 0n, false], ['Member', 0xc6cfdb, 0n, false],
  ['Verified', 0x95a5a6, 0n, false], ['Unverified', 0x555555, 0n, false],
];
const STAFF = ['Owner', 'Admin', 'Moderator'];

// category, who can see it, who can write, text channels, voice channels
const LAYOUT = [
  ['📌 START HERE', 'all', 'staff', ['verify', 'welcome', 'rules', 'announcements', 'updates'], []],
  ['🎬 SKILLS', 'member', 'staff', ['skill-showcase', 'minecraft-style', 'roblox-style-soon', '2-5d-animation-soon'], []],
  ['💬 COMMUNITY', 'member', 'member', ['general', 'introductions', 'your-creations', 'ideas', 'memes', 'bot-commands'], []],
  ['▶️ YOUTUBE', 'member', 'member', ['youtube-videos', 'self-promo'], []],
  ['🛠 SUPPORT', 'member', 'member', ['help', 'bug-reports', 'create-ticket'], []],
  ['💎 VIP', ['VIP Member', 'Premium Buyer'], ['VIP Member', 'Premium Buyer'], ['vip-chat', 'vip-downloads'], []],
  ['🔒 STAFF', 'staff', 'staff', ['staff-chat', 'mod-logs'], []],
  ['🔊 VOICE', 'member', 'member', [], ['Lounge', 'Gaming', 'Creating']],
  ['🎫 TICKETS', 'staff', 'staff', [], []],
];

async function api(env, method, path, body) {
  const r = await fetch('https://discord.com/api/v10' + path, {
    method, headers: { Authorization: 'Bot ' + env.DISCORD_TOKEN, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw Object.assign(new Error(`${method} ${path} -> ${r.status} ${await r.text()}`), { status: r.status });
  return r.status === 204 ? null : r.json();
}

function overwrites(env, roles, see, write) {
  const id = (n) => roles.find((r) => r.name === n)?.id;
  const out = new Map();
  const put = (i, type, allow, deny) => i && out.set(i, { id: i, type, allow: String(allow), deny: String(deny) });
  const names = (w) => w === 'staff' ? [] : w === 'member' ? ['Member'] : w === 'all' ? [] : w;
  put(env.GUILD_ID, 0, see === 'all' ? VIEW | HISTORY : 0n, (see === 'all' ? 0n : VIEW) | (write === 'all' ? 0n : SEND));
  for (const n of names(see)) put(id(n), 0, VIEW | HISTORY | CONNECT | (names(write).includes(n) ? SEND : 0n), 0n);
  for (const n of STAFF) put(id(n), 0, TALK, 0n);
  put(env.APP_ID, 1, TALK, 0n);
  return [...out.values()];
}

const button = (id, label, style) => ({ type: 1, components: [{ type: 2, style, label, custom_id: id }] });

// Safe to run again: it only creates what is missing
async function setup(env) {
  const g = `/guilds/${env.GUILD_ID}`;
  let made = 0;
  const roles = await api(env, 'GET', g + '/roles');
  // new roles go to the bottom, so creating from the top keeps the order
  for (const [name, color, perms, hoist] of ROLES) {
    if (roles.some((r) => r.name === name)) continue;
    if (made >= 35) return false;
    roles.push(await api(env, 'POST', g + '/roles', { name, color, hoist, permissions: String(perms) }));
    made++;
  }
  const channels = await api(env, 'GET', g + '/channels');
  for (const [cat, see, write, texts, voices] of LAYOUT) {
    const perms = overwrites(env, roles, see, write);
    let parent = channels.find((c) => c.type === 4 && c.name === cat);
    if (!parent) {
      if (made >= 35) return false;
      parent = await api(env, 'POST', g + '/channels', { name: cat, type: 4, permission_overwrites: perms });
      channels.push(parent); made++;
    }
    for (const [name, type] of [...texts.map((n) => [n, 0]), ...voices.map((n) => [n, 2])]) {
      if (channels.some((c) => c.parent_id === parent.id && c.name === name)) continue;
      if (made >= 35) return false;
      channels.push(await api(env, 'POST', g + '/channels', { name, type, parent_id: parent.id, permission_overwrites: perms }));
      made++;
    }
  }
  const panels = [
    ['welcome', '👋 **Welcome to INNOX AI WORKSHOP!** Engineering the next.\n🎬 See our skills in #skill-showcase\n💬 Say hi in #general\n🌐 ' + SITE],
    ['rules', '📜 **Rules**\n1️⃣ Be kind and respectful\n2️⃣ No spam or unwanted ads\n3️⃣ No NSFW content\n4️⃣ Never share private info\n5️⃣ Do not share or resell paid skill files\n6️⃣ Follow Discord’s Terms'],
    ['verify', 'Welcome to **INNOX AI WORKSHOP**! Press the button to verify and unlock the server.', button('verify', '✅ Verify', 3)],
    ['create-ticket', 'Need help? Press the button to open a private ticket.', button('ticket', '🎫 Open ticket', 1)],
  ];
  for (const [name, content, row] of panels) {
    const c = channels.find((x) => x.name === name && x.type === 0);
    if (c && !c.last_message_id) await api(env, 'POST', `/channels/${c.id}/messages`, { content, components: row ? [row] : [] });
  }
  return true;
}

async function verify(env, i) {
  const roles = await api(env, 'GET', `/guilds/${env.GUILD_ID}/roles`);
  const base = `/guilds/${env.GUILD_ID}/members/${i.member.user.id}/roles/`;
  for (const n of ['Verified', 'Member']) {
    const r = roles.find((x) => x.name === n);
    if (!r) return 'Roles are missing. Ask the owner to run /setup.';
    await api(env, 'PUT', base + r.id);
  }
  const un = roles.find((x) => x.name === 'Unverified');
  if (un && i.member.roles.includes(un.id)) await api(env, 'DELETE', base + un.id);
  return 'You are verified. Welcome! 🎉';
}

async function openTicket(env, i) {
  const g = `/guilds/${env.GUILD_ID}`, uid = i.member.user.id;
  const [roles, channels] = [await api(env, 'GET', g + '/roles'), await api(env, 'GET', g + '/channels')];
  const cat = channels.find((c) => c.type === 4 && c.name === '🎫 TICKETS');
  if (!cat) return 'Tickets are not set up yet.';
  const old = channels.find((c) => c.parent_id === cat.id && c.topic === uid);
  if (old) return `You already have a ticket: <#${old.id}>`;
  const perms = overwrites(env, roles, 'staff', 'staff').concat({ id: uid, type: 1, allow: String(TALK), deny: '0' });
  const c = await api(env, 'POST', g + '/channels', {
    name: 'ticket-' + i.member.user.username, type: 0, parent_id: cat.id, topic: uid, permission_overwrites: perms,
  });
  await api(env, 'POST', `/channels/${c.id}/messages`, {
    content: `<@${uid}> tell us what you need. Staff will reply here.`, components: [button('close', '🔒 Close ticket', 4)],
  });
  return `Ticket opened: <#${c.id}>`;
}

async function closeTicket(env, i) {
  const c = await api(env, 'GET', '/channels/' + i.channel_id);
  const roles = await api(env, 'GET', `/guilds/${env.GUILD_ID}/roles`);
  const staff = roles.some((r) => STAFF.includes(r.name) && i.member.roles.includes(r.id));
  if (!c.name.startsWith('ticket-') || (c.topic !== i.member.user.id && !staff)) return 'You cannot close this.';
  await api(env, 'DELETE', '/channels/' + c.id);
  return 'Closed.';
}

const can = (i, bit) => (BigInt(i.member.permissions) & (bit | 8n)) !== 0n;
const MANAGE = 8192n;
const reply = (content) => json({ type: 4, data: { content, flags: 64 } });

// A pop-up box, so announcements can have several lines
const ANNOUNCE_FORM = { type: 9, data: { custom_id: 'announce_form', title: '📢 New announcement', components: [
  { type: 1, components: [{ type: 4, custom_id: 'title', label: 'Title', style: 1, max_length: 100, required: true }] },
  { type: 1, components: [{ type: 4, custom_id: 'message', label: 'Message', style: 2, max_length: 1800, required: true }] },
] } };

async function announce(env, i) {
  if (!can(i, MANAGE)) return 'Only staff can announce.';
  const v = Object.fromEntries(i.data.components.map((r) => [r.components[0].custom_id, r.components[0].value]));
  const channels = await api(env, 'GET', `/guilds/${env.GUILD_ID}/channels`);
  const c = channels.find((x) => x.name === 'announcements');
  if (!c) return 'No #announcements channel. Run /setup first.';
  await api(env, 'POST', `/channels/${c.id}/messages`, {
    content: `@everyone\n📢 **${v.title}** ✨\n\n${v.message}\n\n🚀 *INNOX AI WORKSHOP*`,
    allowed_mentions: { parse: ['everyone'] },
  });
  return `Announced in <#${c.id}> ✅`;
}

async function clear(env, i) {
  if (!can(i, MANAGE)) return 'Only staff can delete messages.';
  const n = Math.min(100, Math.max(1, i.data.options?.[0]?.value || 1));
  const list = await api(env, 'GET', `/channels/${i.channel_id}/messages?limit=${n}`);
  // Discord only bulk-deletes messages newer than 14 days
  const ids = list.filter((m) => Date.now() - Date.parse(m.timestamp) < 13.9 * 864e5).map((m) => m.id);
  if (ids.length === 1) await api(env, 'DELETE', `/channels/${i.channel_id}/messages/${ids[0]}`);
  if (ids.length > 1) await api(env, 'POST', `/channels/${i.channel_id}/messages/bulk-delete`, { messages: ids });
  return `🧹 Deleted ${ids.length} message(s).`;
}

const REPLIES = {
  youtube: '▶️ https://www.youtube.com/@innoxedits',
  commands: '**Everyone:** /website /youtube /skills /help /commands\n**Staff:** /announce /ann /clear\n**Admin:** /setup',
  website: `🌐 ${SITE}`,
  skills: '**Minecraft-style town:** demos ready\n**Roblox-style town:** coming soon\n**2.5D animation:** coming soon\n' + SITE + '/skills',
  help: 'Open a ticket in #create-ticket, or email innoxedits@gmail.com',
};
const COMMANDS = [
  { name: 'setup', description: 'Create roles, channels and buttons', default_member_permissions: '8' },
  { name: 'website', description: 'INNOX website link' },
  { name: 'skills', description: 'List of INNOX skills' },
  { name: 'help', description: 'How to get support' },
  { name: 'youtube', description: 'INNOX YouTube channel' },
  { name: 'commands', description: 'List all commands' },
  { name: 'announce', description: 'Post an announcement with @everyone', default_member_permissions: '8192' },
  { name: 'ann', description: 'Short for /announce', default_member_permissions: '8192' },
  { name: 'clear', description: 'Delete recent messages', default_member_permissions: '8192',
    options: [{ type: 4, name: 'amount', description: '1 to 100', required: true, min_value: 1, max_value: 100 }] },
];

const json = (d) => new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } });
const hex = (s) => Uint8Array.from(s.match(/../g) || [], (b) => parseInt(b, 16));

async function verified(env, req, body) {
  const sig = req.headers.get('x-signature-ed25519'), ts = req.headers.get('x-signature-timestamp');
  if (!sig || !ts || !env.DISCORD_PUBLIC_KEY) return false;
  const key = await crypto.subtle.importKey('raw', hex(env.DISCORD_PUBLIC_KEY.trim()), { name: 'Ed25519' }, false, ['verify']);
  return crypto.subtle.verify('Ed25519', key, hex(sig), new TextEncoder().encode(ts + body));
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === 'GET') {
      if (url.pathname !== '/register') return new Response('INNOX bot is running.');
      try {
        await api(env, 'PUT', `/applications/${env.APP_ID}/guilds/${env.GUILD_ID}/commands`, COMMANDS);
        return new Response('Commands added. Go to Discord and type /setup');
      } catch (e) {
        console.log(e.message);
        return new Response('Could not add commands. Check the secrets and that the bot is in your server.', { status: 500 });
      }
    }
    const body = await req.text();
    if (!(await verified(env, req, body))) return new Response('bad signature', { status: 401 });
    const i = JSON.parse(body);
    if (i.type === 1) return json({ type: 1 });
    if (i.guild_id !== env.GUILD_ID) return json({ type: 4, data: { content: 'This bot is for INNOX only.', flags: 64 } });
    const name = i.data.name || i.data.custom_id;
    if (REPLIES[name]) return reply(REPLIES[name]);
    if (name === 'announce' || name === 'ann') return can(i, MANAGE) ? json(ANNOUNCE_FORM) : reply('Only staff can announce.');

    const jobs = {
      setup: async () => {
        if (!(BigInt(i.member.permissions) & 8n)) return 'Only an admin can run this.';
        return (await setup(env)) ? 'Setup finished ✅' : 'Part done. Run /setup again.';
      },
      announce_form: () => announce(env, i), clear: () => clear(env, i),
      verify: () => verify(env, i), ticket: () => openTicket(env, i), close: () => closeTicket(env, i),
    };
    if (!jobs[name]) return json({ type: 4, data: { content: 'Unknown command.', flags: 64 } });
    ctx.waitUntil((async () => {
      let msg;
      try { msg = await jobs[name](); } catch (e) {
        console.log(e.message);
        msg = e.status === 429 ? 'Discord asked me to slow down. Wait a minute and try again.'
          : 'Something failed. Check that the bot has its permissions and its role is above the others.';
      }
      // the reply is gone if the ticket channel was just deleted
      await fetch(`https://discord.com/api/v10/webhooks/${env.APP_ID}/${i.token}/messages/@original`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: msg }),
      }).catch(() => {});
    })());
    return json({ type: 5, data: { flags: 64 } });
  },

  // Auto-role: every minute, give "Unverified" to anyone who has no role yet
  async scheduled(event, env) {
    if (!env.DISCORD_TOKEN || !env.GUILD_ID) return;
    const g = `/guilds/${env.GUILD_ID}`;
    const un = (await api(env, 'GET', g + '/roles')).find((r) => r.name === 'Unverified');
    if (!un) return;
    const members = await api(env, 'GET', g + '/members?limit=1000');
    for (const m of members.filter((m) => !m.user.bot && m.roles.length === 0).slice(0, 40)) {
      await api(env, 'PUT', `${g}/members/${m.user.id}/roles/${un.id}`);
    }
  },
};
