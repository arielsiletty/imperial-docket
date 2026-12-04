import { validateCase, type Case } from '../case.ts';
import { generalsSeal } from './generals-seal.ts';
import { moonbridgeVow } from './moonbridge-vow.ts';

export const legacyHearingPostData = {
  caseId: generalsSeal.id,
  caseVersion: 1,
};

const cases = [generalsSeal, moonbridgeVow];
for (const hearing of cases) {
  const issues = validateCase(hearing);
  if (issues.length > 0) {
    throw new Error(`Invalid case fixture: ${issues.join(' ')}`);
  }
}

export function getCase(caseId: string, caseVersion: number): Case | undefined {
  return cases.find(
    ({ id, version }) => id === caseId && version === caseVersion
  );
}
