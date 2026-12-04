import { reddit } from '@devvit/web/server';
import { generalsSeal } from '../../shared/cases/generals-seal.ts';

export const createPost = () =>
  reddit.submitCustomPost({
    title: generalsSeal.title,
    postData: { caseId: generalsSeal.id, caseVersion: generalsSeal.version },
  });
