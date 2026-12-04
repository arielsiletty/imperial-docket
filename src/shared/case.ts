export type CameraPreset = 'wide' | 'judge' | 'general' | 'prince' | 'evidence';
export type HearingSetting = 'palace' | 'moonbridge';

export type Participant = Readonly<{
  id: string;
  name: string;
  shortName?: string;
}>;

export type Testimony = Readonly<{
  participantId: string;
  cameraPreset: Extract<CameraPreset, 'general' | 'prince'>;
  lines: readonly string[];
}>;

export type Evidence = Readonly<{
  id: string;
  title: string;
  cameraPreset: Extract<CameraPreset, 'evidence'>;
  assetRef: string;
  description: string;
  detailText: string;
  inspectLabel?: string;
  detailLabel?: string;
}>;

export type Verdict = Readonly<{
  id: string;
  label: string;
  description: string;
  epilogue: string;
}>;

export type Case = Readonly<{
  id: string;
  version: number;
  title: string;
  teaser: string;
  setting?: HearingSetting;
  introLines: readonly string[];
  participants: readonly Participant[];
  testimonies: readonly Testimony[];
  evidence: readonly Evidence[];
  verdicts: readonly Verdict[];
  discussionPrompt: string;
}>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonemptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateTextFields(
  record: Record<string, unknown>,
  fields: readonly string[],
  path: string,
  issues: string[]
): void {
  for (const field of fields) {
    if (!isNonemptyText(record[field])) {
      issues.push(`${path}.${field} must be nonempty text.`);
    }
  }
}

function validateLines(value: unknown, path: string, issues: string[]): void {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !Array.from(value).every(isNonemptyText)
  ) {
    issues.push(`${path} must contain at least one line and no blank lines.`);
  }
}

function readEntries(
  value: unknown,
  path: string,
  count: number,
  issues: string[]
): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    const entries: unknown[] = Array.from(value);
    if (entries.length === count && entries.every(isRecord)) {
      return entries;
    }
  }

  issues.push(
    `${path} must contain exactly ${count} ${count === 1 ? 'object' : 'objects'}.`
  );
  return [];
}

function validateDistinct(
  values: readonly unknown[],
  path: string,
  issues: string[]
): void {
  const text = values.filter(isNonemptyText).map((value) => value.trim());
  if (new Set(text).size !== text.length) {
    issues.push(`${path} must be distinct.`);
  }
}

export function validateCase(value: unknown): string[] {
  if (!isRecord(value)) {
    return ['Case must be an object.'];
  }

  const issues: string[] = [];
  validateTextFields(
    value,
    ['id', 'title', 'teaser', 'discussionPrompt'],
    'Case',
    issues
  );
  if (
    typeof value.version !== 'number' ||
    !Number.isSafeInteger(value.version) ||
    value.version < 1
  ) {
    issues.push('Case.version must be a positive safe integer.');
  }
  if (
    value.setting !== undefined &&
    value.setting !== 'palace' &&
    value.setting !== 'moonbridge'
  ) {
    issues.push('Case.setting must be palace or moonbridge.');
  }
  validateLines(value.introLines, 'Case.introLines', issues);

  const participants = readEntries(
    value.participants,
    'Case.participants',
    2,
    issues
  );
  participants.forEach((participant, index) => {
    validateTextFields(
      participant,
      ['id', 'name'],
      `Case.participants[${index}]`,
      issues
    );
  });
  const participantIds = participants.map((participant) => participant.id);
  validateDistinct(participantIds, 'Participant IDs', issues);

  const testimonies = readEntries(
    value.testimonies,
    'Case.testimonies',
    2,
    issues
  );
  testimonies.forEach((testimony, index) => {
    const path = `Case.testimonies[${index}]`;
    if (
      !isNonemptyText(testimony.participantId) ||
      !participantIds.includes(testimony.participantId)
    ) {
      issues.push(`${path}.participantId must identify a case participant.`);
    }
    if (
      testimony.cameraPreset !== 'general' &&
      testimony.cameraPreset !== 'prince'
    ) {
      issues.push(`${path}.cameraPreset must be general or prince.`);
    }
    validateLines(testimony.lines, `${path}.lines`, issues);
  });
  validateDistinct(
    testimonies.map((testimony) => testimony.participantId),
    'Testimony participant IDs',
    issues
  );
  validateDistinct(
    testimonies.map((testimony) => testimony.cameraPreset),
    'Testimony camera presets',
    issues
  );

  const evidence = readEntries(value.evidence, 'Case.evidence', 1, issues);
  evidence.forEach((exhibit, index) => {
    const path = `Case.evidence[${index}]`;
    validateTextFields(
      exhibit,
      ['id', 'title', 'assetRef', 'description', 'detailText'],
      path,
      issues
    );
    if (exhibit.cameraPreset !== 'evidence') {
      issues.push(`${path}.cameraPreset must be evidence.`);
    }
  });

  const verdicts = readEntries(value.verdicts, 'Case.verdicts', 3, issues);
  verdicts.forEach((verdict, index) => {
    validateTextFields(
      verdict,
      ['id', 'label', 'description', 'epilogue'],
      `Case.verdicts[${index}]`,
      issues
    );
  });
  validateDistinct(
    verdicts.map((verdict) => verdict.id),
    'Verdict IDs',
    issues
  );
  validateDistinct(
    verdicts.map((verdict) => verdict.epilogue),
    'Verdict epilogues',
    issues
  );

  return issues;
}
