/* INNOX site Worker — serves the static site, plus one real automation:
   POST /api/notify forwards a contact-form enquiry straight into a Discord
   channel via a webhook. The webhook URL is a Cloudflare secret
   (DISCORD_WEBHOOK_URL) — never put it in this file or in client JS. */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'POST' && url.pathname === '/api/notify') {
      return handleNotify(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};

async function handleNotify(request, env) {
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  if (!env.DISCORD_WEBHOOK_URL) {
    // Automation not wired up yet — fail quietly, never break the form.
    return json({ ok: false, reason: 'not_configured' });
  }

  let data;
  try {
    data = await request.json();
  } catch {
    return json({ ok: false, reason: 'bad_request' }, 400);
  }

  const clean = (v, max) => String(v ?? '').trim().slice(0, max);
  const name = clean(data.name, 150) || 'Unknown';
  const email = clean(data.email, 150);
  const project = clean(data.project, 80) || 'Not specified';
  const budget = clean(data.budget, 80) || 'Not specified';
  const message = clean(data.message, 1500);

  if (!message) return json({ ok: false, reason: 'empty' }, 400);

  const embed = {
    title: 'New client enquiry',
    color: 0x4f7cff,
    fields: [
      { name: 'Name', value: name, inline: true },
      { name: 'Email', value: email || '—', inline: true },
      { name: 'Project type', value: project, inline: true },
      { name: 'Budget', value: budget, inline: true },
      { name: 'Message', value: message },
    ],
    timestamp: new Date().toISOString(),
  };

  try {
    const res = await fetch(env.DISCORD_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ embeds: [embed] }),
    });
    return json({ ok: res.ok });
  } catch {
    return json({ ok: false, reason: 'webhook_failed' });
  }
}
