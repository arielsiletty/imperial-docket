import type { ConfirmVerdict } from './verdict.ts';

export const confirmPreviewVerdict: ConfirmVerdict = async ({ verdictId }) => {
  await new Promise<void>((resolve) => window.setTimeout(resolve, 180));
  return { myVerdictId: verdictId };
};
