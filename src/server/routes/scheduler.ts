import { context, reddit, redis } from '@devvit/web/server';
import { Hono } from 'hono';
import { moonbridgeVow } from '../../shared/cases/moonbridge-vow.ts';
import { releaseEpisode } from '../core/episode-release.ts';
import { createPost } from '../core/post.ts';

export const episodeScheduler = new Hono();

episodeScheduler.post('/release-moonbridge', async (c) => {
  const { subredditName, appName } = context;
  if (!subredditName || !appName)
    return c.json({ status: 'missing context' }, 503);
  const key = `episode:${moonbridgeVow.id}:${moonbridgeVow.version}`;
  try {
    await releaseEpisode({
      isPublished: async () => !!(await redis.get(key)),
      claim: async () =>
        (await redis.set(`${key}:lease`, 'publishing', {
          nx: true,
          expiration: new Date(Date.now() + 15 * 60_000),
        })) === 'OK',
      findPost: async () => {
        const posts = await reddit
          .getNewPosts({ subredditName, limit: 100 })
          .all();
        for (const post of posts) {
          if (post.authorName !== appName || post.title !== moonbridgeVow.title)
            continue;
          const data = await reddit.getPostData(post.id);
          if (
            data?.caseId === moonbridgeVow.id &&
            data.caseVersion === moonbridgeVow.version
          ) {
            return post.id;
          }
        }
        return undefined;
      },
      publish: async () => (await createPost(moonbridgeVow)).id,
      record: async (postId) => {
        await redis.set(key, postId);
      },
    });
    return c.json({ status: 'success' });
  } catch {
    console.error('Could not release the scheduled Moonbridge hearing.');
    return c.json({ status: 'error' }, 503);
  }
});
