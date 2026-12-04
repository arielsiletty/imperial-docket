import { context, reddit } from '@devvit/web/server';
import type { Case } from '../../shared/case.ts';
import { generalsSeal } from '../../shared/cases/generals-seal.ts';
import { legacyHearingPostData } from '../../shared/cases/index.ts';

export const createPost = (hearing: Case = generalsSeal) =>
  reddit.submitCustomPost({
    title: hearing.title,
    postData: { caseId: hearing.id, caseVersion: hearing.version },
  });

export async function isAppOwnedPost(
  postId: NonNullable<typeof context.postId>,
  subredditId: typeof context.subredditId
) {
  const [post, appUser] = await Promise.all([
    reddit.getPostById(postId),
    reddit.getAppUser(),
  ]);
  return (
    !!appUser &&
    post.authorId === appUser.id &&
    post.subredditId === subredditId
  );
}

export async function attachLegacyHearing() {
  const { postId, subredditId, subredditName, userId, username } = context;
  if (!postId || !subredditName || !userId || !username) return false;
  const [owned, data, moderators] = await Promise.all([
    isAppOwnedPost(postId, subredditId),
    reddit.getPostData(postId),
    reddit.getModerators({ subredditName, username, limit: 1 }).all(),
  ]);
  if (!owned || !moderators.some(({ id }) => id === userId)) {
    return false;
  }
  if (data && ('caseId' in data || 'caseVersion' in data)) return false;
  await reddit.mergePostData(postId, legacyHearingPostData);
  return true;
}
