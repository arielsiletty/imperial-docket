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
  strictEqual(getHearingCameraPreset(opening), 'wide');
  strictEqual(
    advanceHearing(generalsSeal, opening, {
      type: 'hear-testimony',
      participantId: 'zhao-ren',
    }),
    opening
  );

  const overview = beginHearing();
  strictEqual(overview.view.kind, 'overview');
  strictEqual(getHearingCameraPreset(overview), 'judge');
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
  strictEqual(getHearingCameraPreset(firstLine), 'prince');

  const secondLine = advanceHearing(generalsSeal, firstLine, {
    type: 'continue',
  });
  strictEqual(secondLine.view.kind, 'testimony');
  strictEqual(secondLine.view.lineIndex, 1);
  strictEqual(getHearingCameraPreset(secondLine), 'prince');
  strictEqual(secondLine.completedParticipantIds.size, 0);

  const completed = advanceHearing(generalsSeal, secondLine, {
    type: 'continue',
  });
  strictEqual(completed.view.kind, 'overview');
  strictEqual(getHearingCameraPreset(completed), 'judge');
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
  strictEqual(getHearingCameraPreset(replay), 'general');
  strictEqual(replay.completedParticipantIds.size, 1);

  const replayComplete = finishTestimony(afterFirst, 'lin-wei');
  deepStrictEqual([...replayComplete.completedParticipantIds], ['lin-wei']);
  deepStrictEqual(
    getRemainingParticipants(generalsSeal, replayComplete).map(({ id }) => id),
    ['zhao-ren']
  );
});

await test('opens the single exhibit between testimonies without changing testimony progress', () => {
  const overview = finishTestimony(beginHearing(), 'lin-wei');
  const inspecting = advanceHearing(generalsSeal, overview, {
    type: 'inspect-evidence',
  });
  strictEqual(inspecting.inspection?.exhibit.id, 'E01');
  strictEqual(inspecting.inspection.detailExpanded, false);
  strictEqual(inspecting.exhibitReviewed, false);
  strictEqual(inspecting.view, overview.view);
  strictEqual(
    inspecting.completedParticipantIds,
    overview.completedParticipantIds
  );
  strictEqual(getHearingCameraPreset(inspecting), 'evidence');

  const reviewed = advanceHearing(generalsSeal, inspecting, {
    type: 'complete-evidence',
  });
  strictEqual(reviewed.exhibitReviewed, true);
  strictEqual(reviewed.inspection, null);
  strictEqual(reviewed.view, overview.view);
  strictEqual(getHearingCameraPreset(reviewed), 'judge');
  const afterSecond = finishTestimony(reviewed, 'zhao-ren');
  deepStrictEqual(
    [...afterSecond.completedParticipantIds],
    ['lin-wei', 'zhao-ren']
  );
  strictEqual(afterSecond.exhibitReviewed, true);
});

await test('restores the exact testimony line and shot after dismissing an exhibit', () => {
  const testimony = advanceHearing(generalsSeal, beginHearing(), {
    type: 'hear-testimony',
    participantId: 'zhao-ren',
  });
  const paused = advanceHearing(generalsSeal, testimony, { type: 'continue' });
  strictEqual(paused.view.kind, 'testimony');
  strictEqual(paused.view.lineIndex, 1);
  const inspecting = advanceHearing(generalsSeal, paused, {
    type: 'inspect-evidence',
  });
  strictEqual(
    advanceHearing(generalsSeal, inspecting, { type: 'continue' }),
    inspecting
  );
  const expanded = advanceHearing(generalsSeal, inspecting, {
    type: 'toggle-evidence-detail',
  });
  strictEqual(expanded.inspection?.detailExpanded, true);
  strictEqual(expanded.exhibitReviewed, false);
  const restored = advanceHearing(generalsSeal, expanded, {
    type: 'dismiss-evidence',
  });
  deepStrictEqual(restored, paused);
  strictEqual(restored.view, paused.view);
  strictEqual(getHearingCameraPreset(restored), 'prince');
});

await test('keeps a completed review after closing a later inspection and resets the magnifier', () => {
  const first = advanceHearing(generalsSeal, beginHearing(), {
    type: 'inspect-evidence',
  });
  const reviewed = advanceHearing(generalsSeal, first, {
    type: 'complete-evidence',
  });
  const reopened = advanceHearing(generalsSeal, reviewed, {
    type: 'inspect-evidence',
  });
  const expanded = advanceHearing(generalsSeal, reopened, {
    type: 'toggle-evidence-detail',
  });
  const collapsed = advanceHearing(generalsSeal, expanded, {
    type: 'toggle-evidence-detail',
  });
  strictEqual(collapsed.inspection?.detailExpanded, false);
  const dismissed = advanceHearing(generalsSeal, expanded, {
    type: 'dismiss-evidence',
  });
  strictEqual(dismissed.exhibitReviewed, true);
  strictEqual(
    advanceHearing(generalsSeal, dismissed, { type: 'inspect-evidence' })
      .inspection?.detailExpanded,
    false
  );
});

await test('does not open inspection before the hearing or mark a closed exhibit reviewed', () => {
  const opening = createHearingState();
  strictEqual(
    advanceHearing(generalsSeal, opening, { type: 'inspect-evidence' }),
    opening
  );
  const overview = beginHearing();
  strictEqual(
    advanceHearing(generalsSeal, overview, { type: 'complete-evidence' }),
    overview
  );
});
