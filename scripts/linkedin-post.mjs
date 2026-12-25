import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const postsUrl = process.env.LINKEDIN_POST_URL;
const postSecret = process.env.LINKEDIN_POST_SECRET;
const dryRun = process.argv.includes('--dry-run');

const posts = JSON.parse(
  await readFile(resolve('scripts/linkedin-posts.json'), 'utf8')
);

const dayNumber = Math.floor(Date.now() / 86_400_000);
const post = posts[dayNumber % posts.length];

if (dryRun) {
  console.log(post.text);
  process.exit(0);
}

if (!postsUrl || !postSecret) {
  throw new Error('Set LINKEDIN_POST_URL and LINKEDIN_POST_SECRET');
}

const response = await fetch(postsUrl, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${postSecret}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ text: post.text }),
});

const result = await response.json().catch(() => ({}));
if (!response.ok) {
  throw new Error(`LinkedIn post failed (${response.status}): ${result.error || 'Unknown error'}`);
}

console.log(`Posted ${post.id}: ${result.postId || 'success'}`);
