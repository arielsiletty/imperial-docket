type EpisodeRelease = {
  isPublished: () => Promise<boolean>;
  claim: () => Promise<boolean>;
  findPost: () => Promise<string | undefined>;
  publish: () => Promise<string>;
  record: (postId: string) => Promise<void>;
};

export async function releaseEpisode({
  isPublished,
  claim,
  findPost,
  publish,
  record,
}: EpisodeRelease) {
  if ((await isPublished()) || !(await claim()) || (await isPublished()))
    return;
  // A previous request may have created the post before losing its response.
  const postId = (await findPost()) ?? (await publish());
  await record(postId);
}
