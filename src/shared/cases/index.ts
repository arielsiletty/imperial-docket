import { validateCase, type Case } from '../case.ts';
import { generalsSeal } from './generals-seal.ts';

export const legacyHearingPostData = {
  caseId: generalsSeal.id,
  caseVersion: 1,
};

const issues = validateCase(generalsSeal);
if (issues.length > 0) {
  throw new Error(`Invalid case fixture: ${issues.join(' ')}`);
}

export function getCase(caseId: string, caseVersion: number): Case | undefined {
  if (caseId === generalsSeal.id && caseVersion === generalsSeal.version) {
    return generalsSeal;
  }

  return undefined;
}
