const LINKEDIN_API_URL = 'https://api.linkedin.com/rest/posts';

function getConfig() {
  const {
    LINKEDIN_ACCESS_TOKEN,
    LINKEDIN_AUTHOR_URN,
    LINKEDIN_POST_SECRET,
    LINKEDIN_API_VERSION = '202611',
  } = process.env;

  if (!LINKEDIN_ACCESS_TOKEN || !LINKEDIN_AUTHOR_URN || !LINKEDIN_POST_SECRET) {
    return null;
  }

  return {
    accessToken: LINKEDIN_ACCESS_TOKEN,
    authorUrn: LINKEDIN_AUTHOR_URN,
    postSecret: LINKEDIN_POST_SECRET,
    apiVersion: LINKEDIN_API_VERSION,
  };
}

function getBearerSecret(request) {
  const authorization = request.headers.authorization || '';
  return authorization.startsWith('Bearer ')
    ? authorization.slice(7)
    : '';
}

export default async function handler(request, response) {
  if (request.method === 'GET') {
    return response.status(200).json({ configured: Boolean(getConfig()) });
  }

  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  const config = getConfig();
  if (!config) {
    return response.status(503).json({ error: 'LinkedIn posting is not configured' });
  }

  if (getBearerSecret(request) !== config.postSecret) {
    return response.status(401).json({ error: 'Unauthorized' });
  }

  const text = typeof request.body?.text === 'string'
    ? request.body.text.trim()
    : '';

  if (!text || text.length > 3000) {
    return response.status(400).json({ error: 'Post text must be between 1 and 3000 characters' });
  }

  if (!/^urn:li:(person|organization):[A-Za-z0-9_-]+$/.test(config.authorUrn)) {
    return response.status(500).json({ error: 'LinkedIn author URN is invalid' });
  }

  try {
    const linkedInResponse = await fetch(LINKEDIN_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
        'Linkedin-Version': config.apiVersion,
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify({
        author: config.authorUrn,
        commentary: text,
        visibility: 'PUBLIC',
        distribution: {
          feedDistribution: 'MAIN_FEED',
          targetEntities: [],
          thirdPartyDistributionChannels: [],
        },
        lifecycleState: 'PUBLISHED',
        isReshareDisabledByAuthor: false,
      }),
    });

    if (!linkedInResponse.ok) {
      const details = await linkedInResponse.text();
      console.error('LinkedIn post failed', {
        status: linkedInResponse.status,
        details,
      });
      return response.status(502).json({ error: 'LinkedIn rejected the post' });
    }

    return response.status(201).json({
      postId: linkedInResponse.headers.get('x-restli-id') || null,
    });
  } catch (error) {
    console.error('LinkedIn post request failed', error);
    return response.status(502).json({ error: 'LinkedIn is temporarily unavailable' });
  }
}
