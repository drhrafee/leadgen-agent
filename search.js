export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  if (req.method !== 'POST') {
    return Response.json({ error: true, message: 'Method not allowed' }, { status: 405 });
  }

  const webhookUrl = process.env.N8N_WEBHOOK_URL;

  if (!webhookUrl) {
    return Response.json({ error: true, message: 'Webhook not configured on server.' }, { status: 500 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: true, message: 'Invalid JSON body.' }, { status: 400 });
  }

  const { trade, country, city } = body;
  const leads = parseInt(body.leads) || 15;

  if (!trade || !country || !city) {
    return Response.json({ error: true, message: 'Missing required fields.' }, { status: 400 });
  }

  const allowed = [
    'united kingdom', 'united states',
    'canada', 'australia', 'new zealand', 'ireland',
  ];

  if (!allowed.includes(country.toLowerCase())) {
    return Response.json({ error: true, message: 'Unsupported country.' }, { status: 400 });
  }

  try {
    const n8nRes = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trade, country, city, leads }),
    });

    let data = {};
    try { data = await n8nRes.json(); } catch (_) {}

    return Response.json(data, { status: n8nRes.status });

  } catch (err) {
    return Response.json(
      { error: true, message: 'Could not reach n8n. ' + err.message },
      { status: 502 }
    );
  }
}