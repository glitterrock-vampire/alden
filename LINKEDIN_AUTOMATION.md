# LinkedIn API automation

This setup publishes a rotating ALDEN post three times per week at 9:00 AM Jamaica time (14:00 UTC) through LinkedIn's Posts API.

## 1. Create a LinkedIn app

1. Create or select an app in the LinkedIn Developer Portal.
2. Add the **Share on LinkedIn** product.
3. Request the `w_member_social` permission.
4. Add `http://localhost:5173/linkedin/callback` as a redirect URI.

The app must be approved for the requested product and permission before posting works.

## 2. Generate the OAuth credentials

Set the app credentials in your shell:

```bash
export LINKEDIN_CLIENT_ID="..."
export LINKEDIN_CLIENT_SECRET="..."
export LINKEDIN_REDIRECT_URI="http://localhost:5173/linkedin/callback"
```

Generate the authorization URL:

```bash
node scripts/linkedin-oauth.mjs authorize
```

Open the URL, approve access, and copy the `code` query parameter from the callback URL. Exchange it:

```bash
node scripts/linkedin-oauth.mjs exchange "AUTHORIZATION_CODE"
```

The script writes `.env.linkedin.local` with mode 600. It contains:

- `LINKEDIN_ACCESS_TOKEN`
- `LINKEDIN_AUTHOR_URN`
- `LINKEDIN_POST_SECRET`
- `LINKEDIN_API_VERSION=202611`

The access token expires. Repeat the OAuth flow when LinkedIn rejects an expired token.

## 3. Configure Vercel

Add these environment variables to the ALDEN Vercel project:

- `LINKEDIN_ACCESS_TOKEN`
- `LINKEDIN_AUTHOR_URN`
- `LINKEDIN_POST_SECRET`
- `LINKEDIN_API_VERSION=202611`

Redeploy after changing environment variables.

The serverless endpoint is:

```text
https://alden-one.vercel.app/api/linkedin-post
```

It requires a bearer secret and does not expose the LinkedIn access token.

## 4. Configure GitHub Actions

Add a repository variable:

- `LINKEDIN_POST_URL=https://alden-one.vercel.app/api/linkedin-post`

Add a repository secret:

- `LINKEDIN_POST_SECRET` with the same value configured in Vercel

The workflow runs Monday, Wednesday and Friday at 14:00 UTC. It rotates through the seven posts in `scripts/linkedin-posts.json`.

## 5. Test before scheduling

Dry-run the current post:

```bash
node scripts/linkedin-post.mjs --dry-run
```

Test the deployed endpoint once:

```bash
curl -X POST "https://alden-one.vercel.app/api/linkedin-post" \
  -H "Authorization: Bearer YOUR_POST_SECRET" \
  -H "Content-Type: application/json" \
  --data '{"text":"ALDEN API test post"}'
```

Delete the test post from LinkedIn if needed. Then enable the scheduled workflow.
