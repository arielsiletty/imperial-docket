/// <reference types="node" />

import { deepStrictEqual, strictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { generalsSeal } from '../../shared/cases/generals-seal.ts';
import {
  advanceHearing,
  canSubmitVerdict,
  createHearingState,
  findVerdict,
  getHearingCameraPreset,
  type HearingAction,
  type HearingState,
} from './state.ts';

function takeActions(
  state: HearingState,
  ...actions: HearingAction[]
): HearingState {
  return actions.reduce(
    (current, action) => advanceHearing(generalsSeal, current, action),
    state
  );
}

function completeHearing(): HearingState {
  return takeActions(
    createHearingState(),
    { type: 'begin-hearing' },
    { type: 'hear-testimony', participantId: 'lin-wei' },
    { type: 'continue' },
    { type: 'continue' },
    { type: 'hear-testimony', participantId: 'zhao-ren' },
    { type: 'continue' },
    { type: 'continue' },
    { type: 'inspect-evidence' },
    { type: 'complete-evidence' },
    { type: 'open-deliberation' }
  );
}

await test('requires each testimony, the reviewed exhibit, and a valid selection before submission', () => {
  const ready = completeHearing();
  strictEqual(canSubmitVerdict(generalsSeal, ready), false);
  strictEqual(
    takeActions(ready, { type: 'select-verdict', verdictId: 'unknown' }),
    ready
  );
  const selected = takeActions(ready, {
    type: 'select-verdict',
    verdictId: 'hold-inquiry',
  });
  strictEqual(canSubmitVerdict(generalsSeal, selected), true);
  const incomplete = [
    { ...selected, completedParticipantIds: new Set(['lin-wei']) },
    { ...selected, completedParticipantIds: new Set(['zhao-ren']) },
    { ...selected, exhibitReviewed: false },
    { ...selected, selectedVerdictId: 'unknown' },
  ];
  for (const state of incomplete) {
    strictEqual(canSubmitVerdict(generalsSeal, state), false);
    strictEqual(takeActions(state, { type: 'submit-verdict' }), state);
  }
});

await test('retains the selected verdict through a review detour and permits changing it before confirmation', () => {
  const state = takeActions(
    completeHearing(),
    { type: 'select-verdict', verdictId: 'void-letter' },
    { type: 'return-to-hearing' },
    { type: 'inspect-evidence' },
    { type: 'dismiss-evidence' },
    { type: 'open-deliberation' }
  );
  strictEqual(state.selectedVerdictId, 'void-letter');
  strictEqual(state.myVerdictId, null);
  strictEqual(state.exhibitReviewed, true);
  deepStrictEqual(
    state.completedParticipantIds,
    new Set(['lin-wei', 'zhao-ren'])
  );
  strictEqual(
    takeActions(state, {
      type: 'select-verdict',
      verdictId: 'accept-fresh-request',
    }).selectedVerdictId,
    'accept-fresh-request'
  );
});

for (const verdict of generalsSeal.verdicts) {
  await test(`uses the confirmed ${verdict.id} outcome and blocks repeat submissions`, () => {
    const submitting = takeActions(
      completeHearing(),
      { type: 'select-verdict', verdictId: verdict.id },
      { type: 'submit-verdict' }
    );
    strictEqual(submitting.view.kind, 'submitting');
    strictEqual(submitting.myVerdictId, null);
    strictEqual(
      takeActions(submitting, { type: 'submit-verdict' }),
      submitting
    );
    strictEqual(
      takeActions(submitting, {
        type: 'verdict-confirmed',
        verdictId: 'unknown',
      }),
      submitting
    );

    const striking = takeActions(submitting, {
      type: 'verdict-confirmed',
      verdictId: verdict.id,
    });
    strictEqual(striking.view.kind, 'striking');
    strictEqual(getHearingCameraPreset(striking), 'judge');
    const epilogue = takeActions(striking, { type: 'finish-strike' });
    strictEqual(epilogue.view.kind, 'epilogue');
    strictEqual(
      findVerdict(generalsSeal, epilogue.myVerdictId)?.epilogue,
      verdict.epilogue
    );
    strictEqual(takeActions(epilogue, { type: 'submit-verdict' }), epilogue);
  });
}

await test('prefers the confirmed verdict over the tentative ID and preserves the selection on failure', () => {
  const submitting = takeActions(
    completeHearing(),
    { type: 'select-verdict', verdictId: 'void-letter' },
    { type: 'submit-verdict' }
  );
  const rejected = takeActions(submitting, { type: 'verdict-failed' });
  deepStrictEqual(rejected.view, {
    kind: 'deliberating',
    submissionFailed: true,
  });
  strictEqual(rejected.selectedVerdictId, 'void-letter');
  strictEqual(rejected.myVerdictId, null);
  strictEqual(canSubmitVerdict(generalsSeal, rejected), true);

  const confirmed = takeActions(submitting, {
    type: 'verdict-confirmed',
    verdictId: 'hold-inquiry',
  });
  strictEqual(confirmed.selectedVerdictId, 'void-letter');
  strictEqual(confirmed.myVerdictId, 'hold-inquiry');
});

await test('restores the recorded ruling on reload and reviews the hearing without submitting again', () => {
  const saved = createHearingState('hold-inquiry');
  strictEqual(saved.view.kind, 'results');
  const replay = takeActions(
    saved,
    { type: 'review-hearing' },
    { type: 'begin-hearing' }
  );
  strictEqual(replay.view.kind, 'overview');
  strictEqual(replay.myVerdictId, 'hold-inquiry');
  strictEqual(takeActions(replay, { type: 'open-deliberation' }), replay);
  strictEqual(takeActions(replay, { type: 'submit-verdict' }), replay);
  strictEqual(
    takeActions(replay, { type: 'show-results' }).view.kind,
    'results'
  );
});

await test('gates community results and restores the authoritative result after a vote conflict', () => {
  const deliberating = takeActions(completeHearing(), {
    type: 'select-verdict',
    verdictId: 'void-letter',
  });
  strictEqual(
    takeActions(deliberating, { type: 'show-results' }),
    deliberating
  );
  const submitting = takeActions(deliberating, { type: 'submit-verdict' });
  strictEqual(takeActions(submitting, { type: 'show-results' }), submitting);
  const restored = takeActions(submitting, {
    type: 'verdict-restored',
    verdictId: 'hold-inquiry',
  });
  strictEqual(restored.view.kind, 'results');
  strictEqual(restored.myVerdictId, 'hold-inquiry');
  strictEqual(takeActions(restored, { type: 'submit-verdict' }), restored);
});
