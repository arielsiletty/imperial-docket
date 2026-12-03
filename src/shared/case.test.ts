/// <reference types="node" />

import { deepStrictEqual, strictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { validateCase } from './case.ts';
import { generalsSeal } from './cases/generals-seal.ts';
import { getCase } from './cases/index.ts';

await test('validates the approved case and its hearing and verdict order', () => {
  deepStrictEqual(validateCase(generalsSeal), []);
  strictEqual(generalsSeal.introLines.length, 1);
  deepStrictEqual(
    generalsSeal.testimonies.map(({ participantId, cameraPreset, lines }) => [
      participantId,
      cameraPreset,
      lines.length,
    ]),
    [
      ['lin-wei', 'general', 2],
      ['zhao-ren', 'prince', 2],
    ]
  );
  deepStrictEqual(
    generalsSeal.evidence.map(({ id, cameraPreset, assetRef }) => [
      id,
      cameraPreset,
      assetRef,
    ]),
    [['E01', 'evidence', 'cancellation-letter']]
  );
  deepStrictEqual(
    generalsSeal.verdicts.map(({ id }) => id),
    ['void-letter', 'hold-inquiry', 'accept-fresh-request']
  );
});

await test('looks up only the exact published case ID and version', () => {
  strictEqual(getCase('generals-seal', 1), generalsSeal);
  strictEqual(getCase('generals-seal', 0), undefined);
  strictEqual(getCase('generals-seal', 2), undefined);
  strictEqual(getCase('unknown', 1), undefined);
});

await test('rejects invalid versions and missing or blank case copy', () => {
  for (const version of [0, -1, 1.5, Number.NaN, '1']) {
    deepStrictEqual(validateCase({ ...generalsSeal, version }), [
      'Case.version must be a positive safe integer.',
    ]);
  }
  deepStrictEqual(
    validateCase({ ...generalsSeal, teaser: ' ', introLines: [] }),
    [
      'Case.teaser must be nonempty text.',
      'Case.introLines must contain at least one line and no blank lines.',
    ]
  );
  deepStrictEqual(validateCase(null), ['Case must be an object.']);
});

await test('rejects excess exhibits and invalid testimony and verdict counts', () => {
  deepStrictEqual(
    validateCase({
      ...generalsSeal,
      testimonies: generalsSeal.testimonies.slice(0, 1),
      evidence: [...generalsSeal.evidence, ...generalsSeal.evidence],
      verdicts: generalsSeal.verdicts.slice(0, 2),
    }),
    [
      'Case.testimonies must contain exactly 2 objects.',
      'Case.evidence must contain exactly 1 object.',
      'Case.verdicts must contain exactly 3 objects.',
    ]
  );
});

await test('rejects unknown and duplicate testimony participants', () => {
  deepStrictEqual(
    validateCase({
      ...generalsSeal,
      testimonies: generalsSeal.testimonies.map((testimony) => ({
        ...testimony,
        participantId: 'unknown',
      })),
    }),
    [
      'Case.testimonies[0].participantId must identify a case participant.',
      'Case.testimonies[1].participantId must identify a case participant.',
      'Testimony participant IDs must be distinct.',
    ]
  );
});

await test('rejects duplicate participant IDs', () => {
  deepStrictEqual(
    validateCase({
      ...generalsSeal,
      participants: generalsSeal.participants.map((participant) => ({
        ...participant,
        id: 'lin-wei',
      })),
    }),
    [
      'Participant IDs must be distinct.',
      'Case.testimonies[1].participantId must identify a case participant.',
    ]
  );
});

await test('rejects camera presets from the wrong hearing stage', () => {
  deepStrictEqual(
    validateCase({
      ...generalsSeal,
      testimonies: generalsSeal.testimonies.map((testimony, index) =>
        index === 0 ? { ...testimony, cameraPreset: 'wide' } : testimony
      ),
      evidence: generalsSeal.evidence.map((exhibit) => ({
        ...exhibit,
        cameraPreset: 'judge',
      })),
    }),
    [
      'Case.testimonies[0].cameraPreset must be general or prince.',
      'Case.evidence[0].cameraPreset must be evidence.',
    ]
  );
});

await test('rejects an omitted epilogue', () => {
  deepStrictEqual(
    validateCase({
      ...generalsSeal,
      verdicts: generalsSeal.verdicts.map(({ id, label, description }) => ({
        id,
        label,
        description,
      })),
    }),
    [
      'Case.verdicts[0].epilogue must be nonempty text.',
      'Case.verdicts[1].epilogue must be nonempty text.',
      'Case.verdicts[2].epilogue must be nonempty text.',
    ]
  );
});

await test('rejects duplicate verdict IDs and epilogues with surrounding whitespace', () => {
  deepStrictEqual(
    validateCase({
      ...generalsSeal,
      verdicts: generalsSeal.verdicts.map((verdict, index) => ({
        ...verdict,
        id: 'void-letter',
        epilogue:
          index === 0
            ? 'The clerk records the decision.'
            : ' The clerk records the decision. ',
      })),
    }),
    ['Verdict IDs must be distinct.', 'Verdict epilogues must be distinct.']
  );
});
