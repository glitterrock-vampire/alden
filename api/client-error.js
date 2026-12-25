export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const payload = req.body;
  if (!payload || typeof payload !== 'object') {
    return res.status(400).json({ error: 'Invalid error report' });
  }

  console.error('[client-error]', {
    type: payload.type,
    message: payload.message,
    stack: payload.stack,
    url: payload.url,
  });
  return res.status(204).end();
}
