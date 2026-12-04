import { deepStrictEqual, equal, ok, rejects } from 'node:assert/strict';
import { test } from 'node:test';
import { createTRPCClient, httpLink, TRPCClientError } from '@trpc/client';
import { Hono } from 'hono';
import { generalsSeal } from '../../shared/cases/generals-seal.ts';
import { moonbridgeVow } from '../../shared/cases/moonbridge-vow.ts';
import {
  countField,
  voteField,
  voteHashKey,
  type VoteContext,
  type VoteRedis,
} from '../core/votes.ts';
import type { AppRouter } from '../trpc.ts';
import { createApi } from './api.ts';

class WatchedHashes implements VoteRedis {
  readonly hashes = new Map<string, Map<string, string>>();
  readonly revisions = new Map<string, number>();
  open = 0;
  writes = 0;
  aborted = 0;
  forcedConflicts = 0;
  loseExecReply = false;
  failRead = false;

  async hGet(key: string, field: string) {
    if (this.failRead) throw new Error('Private Redis diagnostics');
    return this.hashes.get(key)?.get(field);
  }

  async hMGet(key: string, fields: string[]) {
    return Promise.all(
      fields.map(async (field) => (await this.hGet(key, field)) ?? null)
    );
  }

  async watch(key: string) {
    const revision = this.revisions.get(key) ?? 0;
    let fields: Record<string, string> | undefined;
    let active = true;
    let inMulti = false;
    this.open++;
    const close = () => {
      if (active) {
        active = false;
        this.open--;
      }
    };
    return {
      multi: async () => {
        inMulti = true;
      },
      hSet: async (writeKey: string, values: Record<string, string>) => {
        equal(key, writeKey);
        ok(inMulti);
        fields = values;
      },
      exec: async () => {
        close();
        if (
          this.forcedConflicts > 0 ||
          revision !== (this.revisions.get(key) ?? 0)
        ) {
          this.forcedConflicts = Math.max(0, this.forcedConflicts - 1);
          this.aborted++;
          return [];
        }
        ok(inMulti && fields);
        const current = this.hashes.get(key) ?? new Map<string, string>();
        let inserted = 0;
        for (const [field, value] of Object.entries(fields)) {
          inserted += Number(!current.has(field));
          current.set(field, value);
        }
        this.hashes.set(key, current);
        this.revisions.set(key, revision + 1);
        this.writes++;
        if (this.loseExecReply) {
          this.loseExecReply = false;
          throw new Error('Private details about the lost Redis response');
        }
        return [inserted];
      },
      unwatch: async () => close(),
      discard: async () => close(),
    };
  }
}

const identity = { postId: 't3_demo', userId: 't2_alice' };
const postData = { caseId: 'generals-seal', caseVersion: 1 };
const choice = { ...postData, verdictId: 'void-letter' };
const alternative = { ...postData, verdictId: 'hold-inquiry' };
const primaryHash = voteHashKey(identity.postId, generalsSeal);

function testApp(store: WatchedHashes, overrides: Partial<VoteContext> = {}) {
  return new Hono().route(
    '/api',
    createApi(() => ({
      ...identity,
      postData,
      redis: store,
      ...overrides,
    }))
  );
}

function send(app: Hono, payload: unknown) {
  return app.request('/api/verdict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

function assertErrorCode(value: unknown, code: string) {
  ok(value && typeof value === 'object' && 'code' in value);
  equal(value.code, code);
}

await test('reads the post case for signed-out readers without exposing identities or counts', async () => {
  const store = new WatchedHashes();
  store.failRead = true;
  const app = testApp(store, { userId: undefined });
  const result = await app.request('/api/case');
  equal(result.status, 200);
  equal(result.headers.get('Cache-Control'), 'private, no-store');
  deepStrictEqual(await result.json(), {
    case: generalsSeal,
    authenticated: false,
    postUrl: 'https://www.reddit.com/comments/demo/',
    myVerdictId: null,
  });
  const denied = await send(app, choice);
  equal(denied.status, 401);
  assertErrorCode(await denied.json(), 'SIGN_IN_REQUIRED');
  equal(store.writes, 0);
});

await test('recovers missing request metadata from Reddit without assigning unbound posts', async () => {
  const store = new WatchedHashes();
  let stored: unknown = undefined;
  let unavailable = false;
  const app = testApp(store, {
    postData: undefined,
    loadPostData: async () => {
      if (unavailable) throw new Error('Post data lookup failed');
      return stored;
    },
  });
  equal((await app.request('/api/case')).status, 404);
  unavailable = true;
  equal((await app.request('/api/case')).status, 503);
  unavailable = false;
  stored = postData;
  equal((await app.request('/api/trpc/case.get')).status, 200);
  equal((await send(app, choice)).status, 201);
  equal((await app.request('/api/results')).status, 200);
  equal(store.writes, 1);
});

await test('keeps the same post and case available across dates', async (context) => {
  const app = testApp(new WatchedHashes());
  context.mock.timers.enable({
    apis: ['Date'],
    now: new Date('2026-12-04T23:59:59Z'),
  });
  const first = await app.request('/api/case');
  context.mock.timers.setTime(Date.parse('2027-01-04T00:00:00Z'));
  const later = await app.request('/api/case');
  equal(first.status, 200);
  equal(later.status, 200);
  deepStrictEqual(await first.json(), await later.json());
});

await test('serves Moonbridge previews without reading votes and stores Moonbridge votes independently', async () => {
  const store = new WatchedHashes();
  const app = testApp(store, {
    postData: { caseId: moonbridgeVow.id, caseVersion: moonbridgeVow.version },
  });
  store.failRead = true;
  const preview = await app.request('/api/case/preview');
  equal(preview.status, 200);
  deepStrictEqual(await preview.json(), {
    title: moonbridgeVow.title,
    teaser: moonbridgeVow.teaser,
    setting: 'moonbridge',
  });
  store.failRead = false;
  equal((await send(app, choice)).status, 400);
  equal(
    (
      await send(app, {
        caseId: moonbridgeVow.id,
        caseVersion: moonbridgeVow.version,
        verdictId: 'release-the-seats',
      })
    ).status,
    201
  );
  equal(store.hashes.has(primaryHash), false);
  equal((await app.request('/api/results')).status, 200);
});

await test('opens an app-owned starter post without moderator action or vote migration', async () => {
  const store = new WatchedHashes();
  const starter = {
    postData: undefined,
    loadPostData: async () => ({ starterSetting: true }),
    isAppOwnedPost: async () => true,
  };
  const app = testApp(store, starter);
  const response = await app.request('/api/trpc/case.get');
  equal(response.status, 200);
  equal((await response.json()).result.data.case.id, choice.caseId);
  equal((await send(app, choice)).status, 201);
  equal((await testApp(store).request('/api/results')).status, 200);
  equal(store.writes, 1);
  for (const override of [
    { isAppOwnedPost: async () => false },
    { postData: { caseVersion: 99 } },
    { loadPostData: async () => ({ ...postData, caseVersion: 99 }) },
  ]) {
    equal(
      (await testApp(store, { ...starter, ...override }).request('/api/case'))
        .status,
      404
    );
  }
});

await test('retries the same vote after a pre-commit read outage', async () => {
  const store = new WatchedHashes();
  const app = testApp(store);
  store.failRead = true;
  const failed = await send(app, choice);
  equal(failed.status, 503);
  assertErrorCode(await failed.json(), 'STORAGE_UNAVAILABLE');
  equal(store.writes, 0);
  equal(store.open, 0);
  store.failRead = false;
  equal((await send(app, choice)).status, 201);
  equal((await send(app, choice)).status, 200);
  equal(store.writes, 1);
  equal(store.hashes.get(primaryHash)?.get(countField(choice.verdictId)), '1');
});

await test('rejects invalid input, forged identity fields, stale versions, and unresolved posts before writes', async () => {
  const store = new WatchedHashes();
  const app = testApp(store);
  for (const payload of [
    undefined,
    null,
    [],
    { ...choice, userId: 't2_someone' },
    { ...choice, postId: 't3_other' },
    { ...choice, caseId: 'unknown-case' },
    { ...choice, verdictId: 'unknown-ruling' },
    { ...choice, caseVersion: '1' },
  ]) {
    const response = await send(app, payload);
    equal(response.status, 400);
    assertErrorCode(await response.json(), 'INVALID_INPUT');
  }
  const plainText = await app.request('/api/verdict', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(choice),
  });
  equal(plainText.status, 400);
  assertErrorCode(await plainText.json(), 'INVALID_INPUT');
  const stale = await send(app, { ...choice, caseVersion: 2 });
  equal(stale.status, 409);
  assertErrorCode(await stale.json(), 'STALE_VERSION');
  for (const override of [
    { postId: undefined },
    { postId: 'invalid' },
    { postData: undefined },
    { postData: { ...postData, caseVersion: 9 } },
  ]) {
    const unavailable = await testApp(store, override).request('/api/case');
    equal(unavailable.status, 404);
    assertErrorCode(await unavailable.json(), 'CASE_UNAVAILABLE');
  }
  equal(store.open, 0);
  equal(store.writes, 0);
});

await test('creates once, returns the recorded selection on reload, and rejects a different retry', async () => {
  const store = new WatchedHashes();
  const app = testApp(store);
  const first = await send(app, choice);
  equal(first.status, 201);
  deepStrictEqual(await first.json(), {
    myVerdictId: choice.verdictId,
    created: true,
  });
  const retry = await send(app, choice);
  equal(retry.status, 200);
  deepStrictEqual(await retry.json(), {
    myVerdictId: choice.verdictId,
    created: false,
  });
  const conflict = await send(app, alternative);
  equal(conflict.status, 409);
  deepStrictEqual(await conflict.json(), {
    code: 'VOTE_CONFLICT',
    message: 'A ruling is already on record.',
    myVerdictId: choice.verdictId,
  });
  const reload = await app.request('/api/case');
  deepStrictEqual(await reload.json(), {
    case: generalsSeal,
    authenticated: true,
    postUrl: 'https://www.reddit.com/comments/demo/',
    myVerdictId: choice.verdictId,
  });
  equal(store.hashes.get(primaryHash)?.get(countField(choice.verdictId)), '1');
  equal(store.open, 0);
  equal(store.writes, 1);
});

for (const second of [choice, alternative]) {
  await test(`two simultaneous requests from one account count once with ${second.verdictId} as the second choice`, async () => {
    const store = new WatchedHashes();
    const app = testApp(store);
    const responses = await Promise.all([send(app, choice), send(app, second)]);
    const matching = second.verdictId === choice.verdictId;
    deepStrictEqual(
      responses.map((response) => response.status).sort(),
      matching ? [200, 201] : [201, 409]
    );
    const entries = store.hashes.get(primaryHash);
    equal(entries?.size, 2);
    equal(
      entries?.get(countField(entries?.get(voteField(identity.userId)) ?? '')),
      '1'
    );
    equal(store.aborted, 1);
    equal(store.open, 0);
    equal(store.writes, 1);
  });
}

await test('counts concurrent accounts independently and separates different posts and versions', async () => {
  const store = new WatchedHashes();
  const historical = voteHashKey(identity.postId, {
    ...generalsSeal,
    version: 2,
  });
  store.hashes.set(
    historical,
    new Map([
      [voteField(identity.userId), 'hold-inquiry'],
      [countField('hold-inquiry'), '1'],
    ])
  );
  const responses = await Promise.all([
    send(testApp(store), choice),
    send(testApp(store, { userId: 't2_bob' }), choice),
    send(testApp(store, { postId: 't3_other' }), alternative),
  ]);
  deepStrictEqual(
    responses.map(({ status }) => status),
    [201, 201, 201]
  );
  equal(store.hashes.get(primaryHash)?.get(countField(choice.verdictId)), '2');
  equal(
    store.hashes
      .get(voteHashKey('t3_other', generalsSeal))
      ?.get(countField(alternative.verdictId)),
    '1'
  );
  deepStrictEqual(
    [...(store.hashes.get(historical) ?? [])],
    [
      [voteField(identity.userId), 'hold-inquiry'],
      [countField('hold-inquiry'), '1'],
    ]
  );
  equal(store.open, 0);
});

await test('retries watch conflicts up to three attempts and leaves no outstanding watch', async () => {
  const store = new WatchedHashes();
  const app = testApp(store);
  store.forcedConflicts = 3;
  const busy = await send(app, choice);
  equal(busy.status, 503);
  assertErrorCode(await busy.json(), 'STORAGE_UNAVAILABLE');
  equal(store.aborted, 3);
  equal(store.writes, 0);
  equal(store.open, 0);
  store.forcedConflicts = 2;
  equal((await send(app, choice)).status, 201);
  equal(store.aborted, 5);
  equal(store.writes, 1);
});

await test('recovers an uncertain commit through retry and hides raw storage failures', async () => {
  const store = new WatchedHashes();
  const app = testApp(store);
  store.loseExecReply = true;
  const failed = await send(app, choice);
  equal(failed.status, 503);
  const payload = await failed.json();
  assertErrorCode(payload, 'STORAGE_UNAVAILABLE');
  ok(!JSON.stringify(payload).includes('Private'));
  const retry = await send(app, choice);
  equal(retry.status, 200);
  deepStrictEqual(await retry.json(), {
    myVerdictId: choice.verdictId,
    created: false,
  });
  equal(store.writes, 1);
  store.failRead = true;
  equal((await send(app, alternative)).status, 503);
  equal((await app.request('/api/case')).status, 503);
  equal(store.open, 0);
});

await test('refuses to write a vote against invalid or overflowing stored counts', async () => {
  for (const count of ['-1', '4.5', 'bad', String(Number.MAX_SAFE_INTEGER)]) {
    const store = new WatchedHashes();
    store.hashes.set(
      primaryHash,
      new Map([[countField(choice.verdictId), count]])
    );
    equal((await send(testApp(store), choice)).status, 503);
    equal(store.writes, 0);
    equal(store.open, 0);
  }
});

await test('typed tRPC calls share the REST persistence, caching, and error contract', async () => {
  const store = new WatchedHashes();
  const app = testApp(store);
  const trpc = createTRPCClient<AppRouter>({
    links: [
      httpLink({
        url: 'http://example.test/api/trpc',
        fetch: async (url, init) => {
          const result = await app.request(new Request(url, init));
          equal(result.headers.get('Cache-Control'), 'private, no-store');
          return result;
        },
      }),
    ],
  });
  await rejects(
    () => trpc.results.get.query(),
    (error: unknown) => {
      ok(error instanceof TRPCClientError);
      equal(error.data?.httpStatus, 403);
      assertErrorCode(error.data?.domainError, 'VOTE_REQUIRED');
      return true;
    }
  );
  deepStrictEqual(await trpc.verdict.submit.mutate(choice), {
    myVerdictId: choice.verdictId,
    created: true,
  });
  equal((await trpc.case.get.query()).myVerdictId, choice.verdictId);
  const results = await trpc.results.get.query();
  equal(results.myVerdictId, choice.verdictId);
  equal(results.total, 1);

  equal((await send(app, choice)).status, 200);
  await rejects(
    () => trpc.verdict.submit.mutate(alternative),
    (error: unknown) => {
      ok(error instanceof TRPCClientError);
      equal(error.data?.httpStatus, 409);
      deepStrictEqual(error.data?.domainError, {
        code: 'VOTE_CONFLICT',
        message: 'A ruling is already on record.',
        myVerdictId: choice.verdictId,
      });
      return true;
    }
  );
  const malformed = await app.request('/api/trpc/verdict.submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...choice, userId: 't2_extra' }),
  });
  equal(malformed.status, 400);
  const response = await malformed.json();
  assertErrorCode(response.error.data.domainError, 'INVALID_INPUT');
  equal(store.writes, 1);
});

await test('results require a stored ruling and do not expose aggregates in case data', async () => {
  const store = new WatchedHashes();
  const voter = testApp(store);
  equal((await send(voter, choice)).status, 201);
  for (const userId of [undefined, 't2_bob']) {
    const reader = testApp(store, { userId });
    const failed = await reader.request('/api/results');
    equal(failed.status, 403);
    const error = await failed.json();
    assertErrorCode(error, 'VOTE_REQUIRED');
    ok(!('counts' in error) && !('total' in error));
    const caseResponse = await (await reader.request('/api/case')).json();
    equal(caseResponse.myVerdictId, null);
    ok(!('counts' in caseResponse) && !('total' in caseResponse));
  }
});

await test('shows one recorded vote, zero-count rows, then all three independent votes in case order', async () => {
  const store = new WatchedHashes();
  const firstVoter = testApp(store);
  const verdicts = generalsSeal.verdicts;
  equal(verdicts.length, 3);
  const [first, second, third] = verdicts;
  ok(first && second && third);
  equal(
    (await send(firstVoter, { ...choice, verdictId: first.id })).status,
    201
  );
  const firstSummary = await firstVoter.request('/api/results');
  equal(firstSummary.headers.get('Cache-Control'), 'private, no-store');
  deepStrictEqual(await firstSummary.json(), {
    myVerdictId: first.id,
    total: 1,
    counts: verdicts.map(({ id }) => ({
      verdictId: id,
      count: Number(id === first.id),
    })),
  });

  const secondVoter = testApp(store, { userId: 't2_bob' });
  equal(
    (await send(secondVoter, { ...choice, verdictId: second.id })).status,
    201
  );
  equal(
    (
      await send(testApp(store, { userId: 't2_charlie' }), {
        ...choice,
        verdictId: third.id,
      })
    ).status,
    201
  );
  const response = await secondVoter.request('/api/results');
  deepStrictEqual(await response.json(), {
    myVerdictId: second.id,
    total: 3,
    counts: verdicts.map(({ id }) => ({ verdictId: id, count: 1 })),
  });
  equal(
    (await testApp(store, { postId: 't3_other' }).request('/api/results'))
      .status,
    403
  );
  equal(store.writes, 3);
});

await test('fails and retries results independently and rejects corrupt tally snapshots', async () => {
  const store = new WatchedHashes();
  const app = testApp(store);
  equal((await send(app, choice)).status, 201);
  store.failRead = true;
  const failed = await app.request('/api/results');
  equal(failed.status, 503);
  assertErrorCode(await failed.json(), 'STORAGE_UNAVAILABLE');
  store.failRead = false;
  const retried = await app.request('/api/results');
  equal(retried.status, 200);
  const hash = store.hashes.get(primaryHash);
  ok(hash);
  for (const invalid of ['0', 'bad', '-1']) {
    hash.set(countField(choice.verdictId), invalid);
    equal((await app.request('/api/results')).status, 503);
  }
  equal(store.writes, 1);
});
