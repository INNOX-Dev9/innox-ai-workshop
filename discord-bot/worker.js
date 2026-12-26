// INNOX Discord bot (Cloudflare Worker). Secrets live in Worker settings, never in this file:
// DISCORD_PUBLIC_KEY, DISCORD_TOKEN, APP_ID, GUILD_ID
const SITE = 'https://innox-ai-workshop.innoxedits.workers.dev';
const VIEW = 1024n, SEND = 2048n, HISTORY = 65536n, CONNECT = 1048576n;
const TALK = VIEW | SEND | HISTORY;

// name, colour, permissions, shown separately (top to bottom)
const ROLES = [
  ['Owner', 0xf1c40f, 0n, true], ['Admin', 0xe74c3c, 2n | 4n | 16n | 8192n | 268435456n | (1n << 40n), true],
  ['Moderator', 0x2ecc71, 2n | 8192n | (1n << 40n), true], ['YouTuber', 0xff0000, 0n, true],
  ['Friend', 0x9b59b6, 0n, true], ['VIP Member', 0x2f7bff, 0n, true],
  ['Premium Buyer', 0x00d1ff, 0n, true], ['Supporter', 0xff73fa, 0n, true],
  ['Creator', 0xe67e22, 0n, false], ['Beta Tester', 0x1abc9c, 0n, false],
  ['Level 20', 0xffd700, 0n, false], ['Level 10', 0x00ff99, 0n, false], ['Level 5', 0x66ccff, 0n, false],
  ['Updates', 0xbfe0ff, 0n, false], ['Member', 0xc6cfdb, 0n, false],
  ['Verified', 0x95a5a6, 0n, false], ['Unverified', 0x555555, 0n, false],
];
const STAFF = ['Owner', 'Admin', 'Moderator'];

// category, who can see it, who can write, text channels, voice channels
const LAYOUT = [
  ['📌 START HERE', 'all', 'staff', ['verify', 'welcome', 'rules', 'announcements', 'updates'], []],
  ['🎬 SKILLS', 'member', 'staff', ['skill-showcase', 'minecraft-style', 'roblox-style-soon', '2-5d-animation-soon'], []],
  ['💬 COMMUNITY', 'member', 'member', ['general', 'introductions', 'your-creations', 'ideas', 'memes', 'bot-commands', 'do-not-post'], []],
  ['✨ PERKS', 'member', 'staff', ['giveaways', 'get-roles', 'paid-services'], []],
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
    ['paid-services', '💎 **INNOX paid services** (opening soon)\n⭐ INNOX ALL-ACCESS: $35 per month, standard skills\n🎬 Premium skills: $15 each, one-time\n🚧 Nothing can be bought yet. Never pay anyone who messages you privately.\n🌐 ' + SITE + '/vault'],
    ['do-not-post', '🚫 **DO NOT POST HERE** 🚫\nThis is a trap for spam bots. Anyone who writes here is removed automatically.'],
    ['welcome', '👋 **Welcome to INNOX AI WORKSHOP!** Engineering the next.\n🎬 See our skills in #skill-showcase\n💬 Say hi in #general\n🌐 ' + SITE],
    ['rules', '📜 **Rules**\n1️⃣ Be kind and respectful\n2️⃣ No spam or unwanted ads\n3️⃣ No NSFW content\n4️⃣ Never share private info\n5️⃣ Do not share or resell paid skill files\n6️⃣ Follow Discord’s Terms'],
    ['verify', 'Welcome to **INNOX AI WORKSHOP**! Press the button to verify and unlock the server.', button('verify', '✅ Verify', 3)],
    ['create-ticket', 'Need help? Press the button to open a private ticket.', button('ticket', '🎫 Open ticket', 1)],
  ];
  for (const [name, content, row] of panels) {
    const c = channels.find((x) => x.name === name && x.type === 0);
    if (c && !c.last_message_id) await api(env, 'POST', `/channels/${c.id}/messages`, { content, components: row ? [row] : [] });
  }
  await autoModeration(env, roles, channels);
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

const opt = (i, n) => i.data.options?.find((o) => o.name === n)?.value;
async function channelNamed(env, name) {
  return (await api(env, 'GET', `/guilds/${env.GUILD_ID}/channels`)).find((c) => c.type === 0 && c.name === name);
}

// ---- Emoji roles, with an optional limit ----
const PROTECTED = [...STAFF, 'VIP Member', 'Premium Buyer', 'Verified', 'Unverified', 'Member', 'Level 5', 'Level 10', 'Level 20'];

async function emojiRole(env, i) {
  if (!can(i, 268435456n)) return 'Only staff who can manage roles can use this.';
  const name = String(opt(i, 'role')).trim(), emoji = String(opt(i, 'emoji')).trim(), limit = opt(i, 'limit') || 0;
  const roles = await api(env, 'GET', `/guilds/${env.GUILD_ID}/roles`);
  let role = roles.find((r) => r.name.toLowerCase() === name.toLowerCase());
  if (PROTECTED.some((n) => n.toLowerCase() === name.toLowerCase()) || (role && role.permissions !== '0')) {
    return 'That role is protected. Pick another name.';
  }
  const c = await channelNamed(env, 'get-roles');
  if (!c) return 'No #get-roles channel. Run /setup first.';
  role ||= await api(env, 'POST', `/guilds/${env.GUILD_ID}/roles`, { name, permissions: '0' });
  const custom = emoji.match(/^<(a?):(\w+):(\d+)>$/);
  await api(env, 'POST', `/channels/${c.id}/messages`, {
    content: `${emoji} Press the button to get the **${role.name}** role!` +
      (limit ? `\n🔥 Only the first **${limit}** people can get it.` : '\nPress again to remove it.'),
    components: [{ type: 1, components: [{ type: 2, style: 1, label: `Get ${role.name}`.slice(0, 80),
      emoji: custom ? { animated: !!custom[1], name: custom[2], id: custom[3] } : { name: emoji },
      custom_id: `claim:${role.id}:${limit}` }] }],
  });
  return `Posted in <#${c.id}> ✅`;
}

async function claimRole(env, i) {
  const [, roleId, max] = i.data.custom_id.split(':');
  const limit = Number(max), uid = i.member.user.id;
  if (!i.member.roles.length) return 'Please verify first.';
  const path = `/guilds/${env.GUILD_ID}/members/${uid}/roles/${roleId}`;
  const has = i.member.roles.includes(roleId);
  if (!limit) {
    await api(env, has ? 'DELETE' : 'PUT', path);
    return has ? 'Role removed.' : 'You got the role ✅';
  }
  if (has) return 'You already have it 😎';
  // one counter per role handles clicks one at a time, so the limit cannot be passed
  const box = env.CLAIMS.get(env.CLAIMS.idFromName(roleId));
  const { ok, count } = await (await box.fetch(`https://claims/?user=${uid}&limit=${limit}`)).json();
  if (!ok) return `Sorry, all ${limit} spots are taken 😢`;
  await api(env, 'PUT', path);
  return `You got it ✅ (${count}/${limit})`;
}

export class Claims {
  constructor(state) { this.state = state; }
  async fetch(req) {
    if (req.method === 'POST') {
      const { seen, add } = await req.json();
      return this.state.blockConcurrencyWhile(async () => {
        const last = (await this.state.storage.get('last')) || {}, xp = (await this.state.storage.get('xp')) || {}, ups = [];
        for (const [id, n] of Object.entries(add)) {
          const before = levelOf(xp[id] || 0);
          xp[id] = (xp[id] || 0) + n;
          if (levelOf(xp[id]) > before) ups.push({ id, level: levelOf(xp[id]) });
        }
        await this.state.storage.put({ last: { ...last, ...seen }, xp });
        return new Response(JSON.stringify({ ups }));
      });
    }
    const q = new URL(req.url).searchParams, user = q.get('user'), limit = Number(q.get('limit'));
    return this.state.blockConcurrencyWhile(async () => {
      if (q.get('levels')) {
        const [last, xp] = [await this.state.storage.get('last'), await this.state.storage.get('xp')];
        return new Response(JSON.stringify({ last: last || {}, xp: xp || {} }));
      }
      const warned = q.get('warns');
      if (warned) {
        let n = (await this.state.storage.get(warned)) || 0;
        if (q.get('add')) await this.state.storage.put(warned, ++n);
        return new Response(JSON.stringify({ count: n }));
      }
      const list = (await this.state.storage.get('list')) || [];
      let ok = list.includes(user);
      if (!ok && list.length < limit) { list.push(user); await this.state.storage.put('list', list); ok = true; }
      return new Response(JSON.stringify({ ok, count: list.length }));
    });
  }
}

// ---- Giveaways: people react with 🎉, the timer picks winners ----
async function giveaway(env, i) {
  if (!can(i, MANAGE)) return 'Only staff can start a giveaway.';
  const c = await channelNamed(env, 'giveaways');
  if (!c) return 'No #giveaways channel. Run /setup first.';
  const winners = opt(i, 'winners') || 1, end = Math.floor(Date.now() / 1000) + opt(i, 'minutes') * 60;
  const m = await api(env, 'POST', `/channels/${c.id}/messages`, {
    content: '🎁 **GIVEAWAY** 🎁', allowed_mentions: { parse: [] },
    embeds: [{ title: String(opt(i, 'prize')).slice(0, 200), color: 0x2f7bff,
      description: `React with 🎉 to enter!\nEnds <t:${end}:R>`, footer: { text: `winners:${winners} end:${end}` } }],
  });
  await api(env, 'PUT', `/channels/${c.id}/messages/${m.id}/reactions/${encodeURIComponent('🎉')}/@me`);
  return `Giveaway started in <#${c.id}> 🎉`;
}

async function endGiveaways(env) {
  const c = await channelNamed(env, 'giveaways');
  if (!c) return;
  for (const m of await api(env, 'GET', `/channels/${c.id}/messages?limit=50`)) {
    const f = m.author?.id === env.APP_ID && m.embeds?.[0]?.footer?.text?.match(/^winners:(\d+) end:(\d+)$/);
    if (!f || !m.content.includes('GIVEAWAY') || m.content.includes('ENDED') || Number(f[2]) > Date.now() / 1000) continue;
    const users = [];
    for (let after = '0', page = 0; page < 10; page++) {
      const part = await api(env, 'GET', `/channels/${c.id}/messages/${m.id}/reactions/${encodeURIComponent('🎉')}?limit=100&after=${after}`);
      users.push(...part.filter((u) => !u.bot).map((u) => u.id));
      if (part.length < 100) break;
      after = part.at(-1).id;
    }
    const won = [];
    while (users.length && won.length < Number(f[1])) {
      won.push(users.splice(crypto.getRandomValues(new Uint32Array(1))[0] % users.length, 1)[0]);
    }
    // mark as ended first, so it can never be drawn twice
    await api(env, 'PATCH', `/channels/${c.id}/messages/${m.id}`, { content: '🏁 **GIVEAWAY ENDED**' });
    await api(env, 'POST', `/channels/${c.id}/messages`, {
      content: won.length ? `🎊 Congratulations ${won.map((u) => `<@${u}>`).join(', ')}! You won **${m.embeds[0].title}** 🏆`
        : `Nobody entered the giveaway for **${m.embeds[0].title}** 😢`,
      allowed_mentions: { users: won },
    });
  }
}

// ---- Discord's own AutoMod: blocks messages instantly ----
const WORDS_RULE = 'INNOX banned words';
async function autoModeration(env, roles, channels) {
  const path = `/guilds/${env.GUILD_ID}/auto-moderation/rules`;
  const have = await api(env, 'GET', path);
  const logs = channels.find((c) => c.name === 'mod-logs' && c.type === 0);
  const exempt_roles = roles.filter((r) => STAFF.includes(r.name)).map((r) => r.id);
  const rules = [
    [WORDS_RULE, 1, { keyword_filter: ['*discord.gg/*', '*discord.com/invite/*', '*free nitro*'] }],
    ['INNOX bad language', 4, { presets: [1, 2, 3] }],
    ['INNOX spam', 3, undefined],
    ['INNOX mention spam', 5, { mention_total_limit: 5 }],
  ];
  for (const [name, trigger_type, trigger_metadata] of rules) {
    // Discord allows only one of each preset, spam and mention rule
    if (have.some((r) => r.name === name || (trigger_type !== 1 && r.trigger_type === trigger_type))) continue;
    const actions = [{ type: 1 }];
    if (logs) actions.push({ type: 2, metadata: { channel_id: logs.id } });
    await api(env, 'POST', path, { name, event_type: 1, trigger_type, trigger_metadata, actions, enabled: true, exempt_roles });
  }
}

async function bannedWord(env, i) {
  if (!can(i, 32n)) return 'Only admins can change banned words.';
  const path = `/guilds/${env.GUILD_ID}/auto-moderation/rules`;
  const rule = (await api(env, 'GET', path)).find((r) => r.name === WORDS_RULE);
  if (!rule) return 'Run /setup first.';
  const action = opt(i, 'action'), word = String(opt(i, 'word') || '').trim().toLowerCase();
  let list = rule.trigger_metadata.keyword_filter || [];
  if (action === 'list') return list.length ? 'Banned: ||' + list.join(', ') + '||' : 'No banned words.';
  if (!word) return 'Type the word too.';
  list = action === 'remove' ? list.filter((w) => w !== word) : [...new Set([...list, word])];
  await api(env, 'PATCH', `${path}/${rule.id}`, { trigger_metadata: { keyword_filter: list } });
  return action === 'remove' ? 'Removed ✅' : 'Banned ✅';
}

// ---- Warnings, DMs and staff actions ----
async function log(env, text) {
  const c = await channelNamed(env, 'mod-logs');
  if (c) await api(env, 'POST', `/channels/${c.id}/messages`, { content: text, allowed_mentions: { parse: [] } });
}

async function dm(env, userId, content) {
  try {
    const c = await api(env, 'POST', '/users/@me/channels', { recipient_id: userId });
    await api(env, 'POST', `/channels/${c.id}/messages`, { content, allowed_mentions: { parse: [] } });
    return true;
  } catch { return false; }
}

// staff can only act on people below them
async function outranks(env, i, targetId) {
  const g = await api(env, 'GET', `/guilds/${env.GUILD_ID}`);
  if (targetId === g.owner_id || targetId === i.member.user.id || targetId === env.APP_ID) return false;
  if (i.member.user.id === g.owner_id) return true;
  let target;
  try { target = await api(env, 'GET', `/guilds/${env.GUILD_ID}/members/${targetId}`); } catch (e) { if (e.status === 404) return true; throw e; }
  const top = (ids) => Math.max(0, ...g.roles.filter((r) => ids.includes(r.id)).map((r) => r.position));
  return top(i.member.roles) > top(target.roles);
}

const timeout = (env, id, minutes) => api(env, 'PATCH', `/guilds/${env.GUILD_ID}/members/${id}`,
  { communication_disabled_until: new Date(Date.now() + minutes * 60000).toISOString() });

async function msg(env, i) {
  if (!can(i, MANAGE)) return 'Only staff can send DMs.';
  const id = opt(i, 'user'), text = String(opt(i, 'text')).slice(0, 1800);
  const sent = await dm(env, id, `📩 Message from **INNOX AI WORKSHOP** staff:\n${text}`);
  await log(env, `📩 <@${i.member.user.id}> sent a DM to <@${id}>: ${text.slice(0, 500)}`);
  return sent ? 'DM sent ✅' : 'Could not DM them. Their DMs are closed.';
}

async function moderate(env, i) {
  const kind = i.data.name;
  const need = { warn: 1n << 40n, warnings: 1n << 40n, timeout: 1n << 40n, kick: 2n, ban: 4n }[kind];
  if (!can(i, need)) return 'You are not allowed to do that.';
  const id = opt(i, 'user'), reason = String(opt(i, 'reason') || 'No reason given').slice(0, 300);
  const box = env.CLAIMS.get(env.CLAIMS.idFromName('warns'));
  if (kind === 'warnings') return `<@${id}> has ${(await (await box.fetch(`https://claims/?warns=${id}`)).json()).count} warning(s).`;
  if (!(await outranks(env, i, id))) return 'You cannot do that to this person.';
  let done;
  if (kind === 'warn') {
    const { count } = await (await box.fetch(`https://claims/?warns=${id}&add=1`)).json();
    await dm(env, id, `⚠️ You were warned in INNOX AI WORKSHOP: ${reason} (warning ${count})`);
    done = `⚠️ Warned <@${id}> (${count}): ${reason}`;
    if (count >= 3) { await timeout(env, id, 60); done += '\n🔇 Timed out for 1 hour (3 or more warnings).'; }
  } else if (kind === 'timeout') {
    await timeout(env, id, opt(i, 'minutes'));
    done = `🔇 Timed out <@${id}>: ${reason}`;
  } else {
    await dm(env, id, `You were ${kind === 'kick' ? 'kicked from' : 'banned from'} INNOX AI WORKSHOP: ${reason}`);
    if (kind === 'kick') await api(env, 'DELETE', `/guilds/${env.GUILD_ID}/members/${id}`);
    else await api(env, 'PUT', `/guilds/${env.GUILD_ID}/bans/${id}`, {});
    done = `${kind === 'kick' ? '👢 Kicked' : '🔨 Banned'} <@${id}>: ${reason}`;
  }
  await log(env, `${done}\nBy <@${i.member.user.id}>`);
  return done;
}

// ---- Honeypot: remove whoever writes in #do-not-post ----
async function honeypot(env) {
  const c = await channelNamed(env, 'do-not-post');
  if (!c) return;
  const list = await api(env, 'GET', `/channels/${c.id}/messages?limit=10`);
  const people = [...new Set(list.filter((m) => !m.author.bot && !m.webhook_id).map((m) => m.author.id))];
  if (!people.length) return;
  const roles = await api(env, 'GET', `/guilds/${env.GUILD_ID}/roles`);
  for (const id of people.slice(0, 5)) {
    const m = await api(env, 'GET', `/guilds/${env.GUILD_ID}/members/${id}`).catch(() => null);
    const staff = m && roles.some((r) => STAFF.includes(r.name) && m.roles.includes(r.id));
    try {
      if (m && !staff) {
        // ban then unban: removes them and their last hour of messages, they can rejoin
        await api(env, 'PUT', `/guilds/${env.GUILD_ID}/bans/${id}`, { delete_message_seconds: 3600 });
        await api(env, 'DELETE', `/guilds/${env.GUILD_ID}/bans/${id}`);
        await log(env, `🍯 Honeypot removed <@${id}>`);
      }
    } catch (e) { console.log(e.message); }
    for (const x of list.filter((x) => x.author.id === id)) {
      await api(env, 'DELETE', `/channels/${c.id}/messages/${x.id}`).catch(() => {});
    }
  }
}

// ---- Levels: 15 XP for each minute you chat ----
const XP_CHANNELS = ['general', 'introductions', 'your-creations', 'ideas', 'memes', 'bot-commands', 'help'];
const levelOf = (xp) => Math.floor(Math.sqrt(xp / 100));
const levelBox = (env) => env.CLAIMS.get(env.CLAIMS.idFromName('levels'));
const levelData = async (env) => (await levelBox(env).fetch('https://claims/?levels=1')).json();

async function countXp(env) {
  const channels = (await api(env, 'GET', `/guilds/${env.GUILD_ID}/channels`)).filter((c) => c.type === 0);
  const { last } = await levelData(env);
  const seen = {}, add = {};
  for (const c of channels.filter((c) => XP_CHANNELS.includes(c.name))) {
    // only channels with something new are read
    if (!c.last_message_id || c.last_message_id === last[c.id]) continue;
    seen[c.id] = c.last_message_id;
    if (!last[c.id]) continue;
    const list = await api(env, 'GET', `/channels/${c.id}/messages?limit=50&after=${last[c.id]}`);
    for (const m of list) if (!m.author.bot) add[m.author.id] = 15;
  }
  if (!Object.keys(seen).length) return;
  const { ups } = await (await levelBox(env).fetch('https://claims/', { method: 'POST', body: JSON.stringify({ seen, add }) })).json();
  if (!ups.length) return;
  const roles = await api(env, 'GET', `/guilds/${env.GUILD_ID}/roles`);
  const out = channels.find((x) => x.name === 'bot-commands');
  for (const { id, level } of ups.slice(0, 5)) {
    const role = roles.find((r) => r.name === `Level ${level}`);
    if (role) await api(env, 'PUT', `/guilds/${env.GUILD_ID}/members/${id}/roles/${role.id}`).catch((e) => console.log(e.message));
    if (out) await api(env, 'POST', `/channels/${out.id}/messages`, {
      content: `🎉 <@${id}> reached **level ${level}**! ⭐`, allowed_mentions: { users: [id] },
    });
  }
}

async function rank(env, i) {
  const { xp } = await levelData(env);
  const id = opt(i, 'user') || i.member.user.id, mine = xp[id] || 0;
  return `⭐ <@${id}>: level **${levelOf(mine)}** · ${mine} XP`;
}

async function leaderboard(env) {
  const top = Object.entries((await levelData(env)).xp).sort((a, b) => b[1] - a[1]).slice(0, 10);
  if (!top.length) return 'No XP yet. Start chatting! 💬';
  return '🏆 **Top chatters**\n' + top.map(([id, x], n) => `${n + 1}. <@${id}> · level ${levelOf(x)} (${x} XP)`).join('\n');
}

// ---- Polls and fun ----
const say = (content) => json({ type: 4, data: { content, allowed_mentions: { parse: [] } } });
const pick = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;

function quick(i, name) {
  if (name === 'poll') {
    const answers = [1, 2, 3, 4, 5].map((n) => opt(i, 'option' + n)).filter(Boolean)
      .map((text) => ({ poll_media: { text: String(text).slice(0, 55) } }));
    return json({ type: 4, data: { poll: { question: { text: String(opt(i, 'question')).slice(0, 300) },
      answers, duration: opt(i, 'hours') || 24, allow_multiselect: false } } });
  }
  if (name === 'coinflip') return say(pick(2) ? '🪙 Heads!' : '🪙 Tails!');
  if (name === 'dice') return say(`🎲 You rolled **${pick(6) + 1}**`);
  if (name === '8ball') return say(`🎱 ${String(opt(i, 'question')).slice(0, 200)}\n**${['Yes!', 'No.', 'Maybe…', 'Definitely ✨', 'Ask again later', 'I doubt it'][pick(6)]}**`);
  if (name === 'suggest') return say(`💡 **Suggestion** from <@${i.member.user.id}>:\n${String(opt(i, 'idea')).slice(0, 1500)}\n👍 👎 React to vote`);
  return null;
}

// ---- One command adds all INNOX emojis ----
const EMOJIS = ['innox', 'side_eye', 'blur_cat',
  'smug', 'what', 'peek', 'unamused', 'shocked', 'loading', 'judging', 'uno', 'puppy', 'sob', 'buffering', 'middle_finger',
  ...['laugh', 'cry', 'angry', 'love', 'wink', 'surprised', 'cool'].map((m) => 'yoru_' + m),
  ...['laugh', 'cry', 'grumpy', 'angry', 'think', 'sleep', 'wink', 'surprised', 'love', 'pout', 'happy', 'excited'].map((m) => 'kuro_' + m),
  ...['laugh', 'angry', 'cry', 'grumpy', 'think', 'sleep', 'kiss', 'wink', 'surprised', 'smirk', 'cool', 'shy', 'grin', 'sad', 'mad', 'sigh'].map((m) => 'shiro_' + m)];
const EMOJI_URL = 'https://raw.githubusercontent.com/INNOX-Dev9/innox-ai-workshop/main/discord-bot/emojis/';

async function addEmojis(env, i) {
  if (!(BigInt(i.member.permissions) & 8n)) return 'Only an admin can run this.';
  const path = `/guilds/${env.GUILD_ID}/emojis`;
  const have = (await api(env, 'GET', path)).map((e) => e.name);
  let added = 0;
  const missing = EMOJIS.filter((n) => !have.includes(n));
  for (const name of missing.slice(0, 20)) {
    const file = await fetch(EMOJI_URL + name + '.png');
    if (!file.ok) return 'Could not download the emoji pictures.';
    const image = 'data:image/png;base64,' + btoa(String.fromCharCode(...new Uint8Array(await file.arrayBuffer())));
    await api(env, 'POST', path, { name, image });
    added++;
  }
  if (missing.length > added) return `Added ${added} emojis. Run /emojis again for the rest.`;
  return added ? `Added ${added} emojis 🎉 Try :innox:` : 'All INNOX emojis are already here ✅';
}

const REPLIES = {
  youtube: '▶️ https://www.youtube.com/@innoxedits',
  commands: '**Everyone:** /website /youtube /skills /help /commands /rank /leaderboard /poll /suggest /8ball /dice /coinflip\n**Staff:** /announce /ann /clear /giveaway /emojirole /msg /warn /warnings /timeout /kick /ban /bannedword\n**Admin:** /setup /emojis',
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
  { name: 'giveaway', description: 'Start a giveaway', default_member_permissions: '8192', options: [
    { type: 3, name: 'prize', description: 'What can people win?', required: true },
    { type: 4, name: 'minutes', description: 'How long (10080 = 7 days)', required: true, min_value: 1, max_value: 43200 },
    { type: 4, name: 'winners', description: 'Number of winners', min_value: 1, max_value: 20 },
  ] },
  { name: 'emojirole', description: 'Post an emoji button that gives a role', default_member_permissions: '268435456', options: [
    { type: 3, name: 'emoji', description: 'For example 😄', required: true },
    { type: 3, name: 'role', description: 'Role name, for example OG', required: true },
    { type: 4, name: 'limit', description: 'Only this many people (leave empty for no limit)', min_value: 1, max_value: 1000 },
  ] },
  { name: 'msg', description: 'DM a person', default_member_permissions: '8192', options: [
    { type: 6, name: 'user', description: 'Who', required: true }, { type: 3, name: 'text', description: 'Message', required: true }] },
  ...[['warn', 'Warn a person', 1n << 40n], ['warnings', 'Count warnings', 1n << 40n], ['timeout', 'Mute for some minutes', 1n << 40n],
    ['kick', 'Kick a person', 2n], ['ban', 'Ban a person', 4n]].map(([name, description, bit]) => ({
    name, description, default_member_permissions: String(bit), options: [
      { type: 6, name: 'user', description: 'Who', required: true },
      ...(name === 'timeout' ? [{ type: 4, name: 'minutes', description: 'Minutes', required: true, min_value: 1, max_value: 40320 }] : []),
      ...(name === 'warnings' ? [] : [{ type: 3, name: 'reason', description: 'Why' }]),
    ] })),
  { name: 'bannedword', description: 'Add, remove or list banned words', default_member_permissions: '32', options: [
    { type: 3, name: 'action', description: 'What to do', required: true, choices: ['add', 'remove', 'list'].map((v) => ({ name: v, value: v })) },
    { type: 3, name: 'word', description: 'The word' }] },
  { name: 'poll', description: 'Start a poll', options: [
    { type: 3, name: 'question', description: 'What to ask', required: true }, { type: 3, name: 'option1', description: 'First choice', required: true }, { type: 3, name: 'option2', description: 'Second choice', required: true },
    { type: 3, name: 'option3', description: 'Third choice', required: false }, { type: 3, name: 'option4', description: 'Fourth choice', required: false }, { type: 3, name: 'option5', description: 'Fifth choice', required: false },
    { type: 4, name: 'hours', description: 'How long (default 24)', min_value: 1, max_value: 768 }] },
  { name: 'rank', description: 'Your level', options: [{ type: 6, name: 'user', description: 'Someone else' }] },
  { name: 'leaderboard', description: 'Top chatters' },
  { name: 'suggest', description: 'Share an idea', options: [{ type: 3, name: 'idea', description: 'Your idea', required: true }] },
  { name: '8ball', description: 'Ask the magic ball', options: [{ type: 3, name: 'question', description: 'Your question', required: true }] },
  { name: 'dice', description: 'Roll a dice' },
  { name: 'coinflip', description: 'Flip a coin' },
  { name: 'emojis', description: 'Add all INNOX emojis', default_member_permissions: '8' },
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
    const fun = quick(i, name);
    if (fun) return fun;
    if (name === 'announce' || name === 'ann') return can(i, MANAGE) ? json(ANNOUNCE_FORM) : reply('Only staff can announce.');

    const jobs = {
      emojis: () => addEmojis(env, i),
      rank: () => rank(env, i), leaderboard: () => leaderboard(env),
      msg: () => msg(env, i), bannedword: () => bannedWord(env, i),
      ...Object.fromEntries(['warn', 'warnings', 'timeout', 'kick', 'ban'].map((n) => [n, () => moderate(env, i)])),
      giveaway: () => giveaway(env, i), emojirole: () => emojiRole(env, i),
      setup: async () => {
        if (!(BigInt(i.member.permissions) & 8n)) return 'Only an admin can run this.';
        return (await setup(env)) ? 'Setup finished ✅' : 'Part done. Run /setup again.';
      },
      announce_form: () => announce(env, i), clear: () => clear(env, i),
      verify: () => verify(env, i), ticket: () => openTicket(env, i), close: () => closeTicket(env, i),
    };
    if (name.startsWith('claim:')) jobs[name] = () => claimRole(env, i);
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

  // every minute: auto-role and finished giveaways
  async scheduled(event, env) {
    if (!env.DISCORD_TOKEN || !env.GUILD_ID) return;
    for (const job of [honeypot, autoRole, endGiveaways, countXp]) {
      try { await job(env); } catch (e) { console.log(e.message); }
    }
  },
};

// give "Unverified" to anyone who has no role yet
async function autoRole(env) {
    const g = `/guilds/${env.GUILD_ID}`;
    const un = (await api(env, 'GET', g + '/roles')).find((r) => r.name === 'Unverified');
    if (!un) return;
    const members = await api(env, 'GET', g + '/members?limit=1000');
    for (const m of members.filter((m) => !m.user.bot && m.roles.length === 0).slice(0, 10)) {
      await api(env, 'PUT', `${g}/members/${m.user.id}/roles/${un.id}`);
      const c = await channelNamed(env, 'welcome');
      if (c) await api(env, 'POST', `/channels/${c.id}/messages`, {
        content: `👋 Welcome <@${m.user.id}> to **INNOX AI WORKSHOP**! ✨\nWe make AI skills for animated videos 🎬\n✅ Verify in #verify · 📜 Read #rules\n🌐 ${SITE}`,
        allowed_mentions: { users: [m.user.id] },
      });
    }
}
