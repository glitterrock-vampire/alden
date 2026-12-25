import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const clientId = process.env.LINKEDIN_CLIENT_ID;
const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
const redirectUri = process.env.LINKEDIN_REDIRECT_URI || 'http://localhost:5173/linkedin/callback';
const command = process.argv[2];
const code = process.argv[3];

if (!clientId) {
  throw new Error('Set LINKEDIN_CLIENT_ID');
}

if (command === 'authorize') {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'openid profile email w_member_social',
    state: randomBytes(16).toString('hex'),
  });
  console.log(`https://www.linkedin.com/oauth/v2/authorization?${params}`);
  process.exit(0);
}

if (command !== 'exchange' || !code) {
  throw new Error('Use: node scripts/linkedin-oauth.mjs authorize OR ... exchange AUTH_CODE');
}

if (!clientSecret) {
  throw new Error('Set LINKEDIN_CLIENT_SECRET');
}

const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    client_secret: clientSecret,
  }),
});

const token = await tokenResponse.json();
if (!tokenResponse.ok || !token.access_token) {
  throw new Error(`LinkedIn token exchange failed: ${token.error_description || token.error || tokenResponse.status}`);
}

const profileResponse = await fetch('https://api.linkedin.com/v2/userinfo', {
  headers: { Authorization: `Bearer ${token.access_token}` },
});
const profile = await profileResponse.json();
if (!profileResponse.ok || !profile.sub) {
  throw new Error(`LinkedIn profile lookup failed: ${profile.error_description || profile.error || profileResponse.status}`);
}

const postSecret = randomBytes(32).toString('hex');
const envText = [
  `LINKEDIN_ACCESS_TOKEN=${token.access_token}`,
  `LINKEDIN_AUTHOR_URN=urn:li:person:${profile.sub}`,
  `LINKEDIN_POST_SECRET=${postSecret}`,
  'LINKEDIN_API_VERSION=202611',
  '',
].join('\n');

await writeFile(resolve('.env.linkedin.local'), envText, { mode: 0o600 });
console.log('Wrote .env.linkedin.local with mode 600.');
console.log('Add LINKEDIN_ACCESS_TOKEN, LINKEDIN_AUTHOR_URN, LINKEDIN_POST_SECRET and LINKEDIN_API_VERSION to Vercel.');
