import { equal, rejects } from 'node:assert/strict';
import { test } from 'node:test';
import { releaseEpisode } from './episode-release.ts';

await test('simultaneous scheduler runs publish one episode', async () => {
  let claimed = false;
  let postId: string | undefined;
  let posts = 0;
  const release = () =>
    releaseEpisode({
      isPublished: async () => !!postId,
      claim: async () => {
        if (claimed) return false;
        claimed = true;
        return true;
      },
      findPost: async () => undefined,
      publish: async () => {
        posts++;
        return 't3_scheduled';
      },
      record: async (id) => {
        postId = id;
      },
    });
  await Promise.all([release(), release()]);
  await release();
  equal(posts, 1);
  equal(postId, 't3_scheduled');
});

await test('a later scheduler run recovers a post after losing the publish response', async () => {
  let postId: string | undefined;
  let recorded: string | undefined;
  let posts = 0;
  const releaseAfterLease = () =>
    releaseEpisode({
      isPublished: async () => !!recorded,
      claim: async () => true,
      findPost: async () => postId,
      publish: async () => {
        posts++;
        postId = 't3_recovered';
        throw new Error('Lost response');
      },
      record: async (id) => {
        recorded = id;
      },
    });
  await rejects(releaseAfterLease(), /Lost response/);
  await releaseAfterLease();
  equal(posts, 1);
  equal(recorded, 't3_recovered');
});
