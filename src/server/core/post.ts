import { context, reddit } from '@devvit/web/server';
import { generalsSeal } from '../../shared/cases/generals-seal.ts';

const hearingPostData = {
  caseId: generalsSeal.id,
  caseVersion: generalsSeal.version,
};

export const createPost = () =>
  reddit.submitCustomPost({
    title: generalsSeal.title,
    postData: hearingPostData,
  });

export async function attachLegacyHearing() {
  const { postId, subredditId, subredditName, userId, username } = context;
  if (!postId || !subredditName || !userId || !username) return false;
  const [post, appUser, data, moderators] = await Promise.all([
    reddit.getPostById(postId),
    reddit.getAppUser(),
    reddit.getPostData(postId),
    reddit.getModerators({ subredditName, username, limit: 1 }).all(),
  ]);
  if (
    !appUser ||
    post.authorId !== appUser.id ||
    post.subredditId !== subredditId ||
    !moderators.some(({ id }) => id === userId)
  ) {
    return false;
  }
  if (data && ('caseId' in data || 'caseVersion' in data)) return false;
  await reddit.mergePostData(postId, hearingPostData);
  return true;
}
