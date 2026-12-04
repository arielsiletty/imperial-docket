/// <reference types="node" />

import { deepStrictEqual, strictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { generalsSeal } from '../../shared/cases/generals-seal.ts';
import {
  advanceHearing,
  createHearingState,
  getHearingCameraPreset,
  getRemainingParticipants,
  type HearingState,
} from './state.ts';

function beginHearing(): HearingState {
  return advanceHearing(generalsSeal, createHearingState(), {
    type: 'begin-hearing',
  });
}

function finishTestimony(
  state: HearingState,
  participantId: string
): HearingState {
  const hearing = advanceHearing(generalsSeal, state, {
    type: 'hear-testimony',
    participantId,
  });
  const finalLine = advanceHearing(generalsSeal, hearing, { type: 'continue' });
  return advanceHearing(generalsSeal, finalLine, { type: 'continue' });
}

await test('starts on the clerk and moves from wide to judge when the hearing begins', () => {
  const opening = createHearingState();
  strictEqual(opening.view.kind, 'opening');
  strictEqual(getHearingCameraPreset(opening.view), 'wide');
  strictEqual(
    advanceHearing(generalsSeal, opening, {
      type: 'hear-testimony',
      participantId: 'zhao-ren',
    }),
    opening
  );

  const overview = beginHearing();
  strictEqual(overview.view.kind, 'overview');
  strictEqual(getHearingCameraPreset(overview.view), 'judge');
  strictEqual(
    advanceHearing(generalsSeal, overview, {
      type: 'hear-testimony',
      participantId: 'unknown',
    }),
    overview
  );
  strictEqual(
    advanceHearing(generalsSeal, overview, { type: 'continue' }),
    overview
  );
});

await test('holds the speaker shot until the final Continue records completion', () => {
  const firstLine = advanceHearing(generalsSeal, beginHearing(), {
    type: 'hear-testimony',
    participantId: 'zhao-ren',
  });
  strictEqual(firstLine.view.kind, 'testimony');
  strictEqual(firstLine.view.lineIndex, 0);
  strictEqual(getHearingCameraPreset(firstLine.view), 'prince');

  const secondLine = advanceHearing(generalsSeal, firstLine, {
    type: 'continue',
  });
  strictEqual(secondLine.view.kind, 'testimony');
  strictEqual(secondLine.view.lineIndex, 1);
  strictEqual(getHearingCameraPreset(secondLine.view), 'prince');
  strictEqual(secondLine.completedParticipantIds.size, 0);

  const completed = advanceHearing(generalsSeal, secondLine, {
    type: 'continue',
  });
  strictEqual(completed.view.kind, 'overview');
  strictEqual(getHearingCameraPreset(completed.view), 'judge');
  deepStrictEqual([...completed.completedParticipantIds], ['zhao-ren']);
  strictEqual(secondLine.completedParticipantIds.size, 0);
});

const readingOrders = [
  { first: 'lin-wei', second: 'zhao-ren' },
  { first: 'zhao-ren', second: 'lin-wei' },
];

for (const { first, second } of readingOrders) {
  await test(`completes both testimonies in order ${first}, then ${second}`, () => {
    const afterFirst = finishTestimony(beginHearing(), first);
    deepStrictEqual(
      getRemainingParticipants(generalsSeal, afterFirst).map(({ id }) => id),
      [second]
    );

    const complete = finishTestimony(afterFirst, second);
    strictEqual(complete.view.kind, 'overview');
    deepStrictEqual(complete.completedParticipantIds, new Set([first, second]));
    deepStrictEqual(getRemainingParticipants(generalsSeal, complete), []);
  });
}

await test('replay starts from the first line and preserves reviewed testimony', () => {
  const afterFirst = finishTestimony(beginHearing(), 'lin-wei');
  const replay = advanceHearing(generalsSeal, afterFirst, {
    type: 'hear-testimony',
    participantId: 'lin-wei',
  });
  strictEqual(replay.view.kind, 'testimony');
  strictEqual(replay.view.lineIndex, 0);
  strictEqual(getHearingCameraPreset(replay.view), 'general');
  strictEqual(replay.completedParticipantIds.size, 1);

  const replayComplete = finishTestimony(afterFirst, 'lin-wei');
  deepStrictEqual([...replayComplete.completedParticipantIds], ['lin-wei']);
  deepStrictEqual(
    getRemainingParticipants(generalsSeal, replayComplete).map(({ id }) => id),
    ['zhao-ren']
  );
});
