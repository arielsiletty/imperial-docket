# Imperial Docket

<img src="public/court/imperial-emblem.webp" alt="Imperial Docket emblem" width="120">

**Hear the court. Weigh the evidence. Make your ruling.**

Imperial Docket is a courtroom mystery game inside Reddit. Preside over fictional disputes in Yungai, hear both parties, and decide how the court should proceed.

[Play the original hearing](https://www.reddit.com/r/imperial_docket_dev/comments/1ybwp3d/imperialdocket/) · [Browse hearings](https://www.reddit.com/r/imperial_docket_dev/)

## Hearings

| Case | Setting | Availability |
| --- | --- | --- |
| **The General’s Seal** | A disputed letter threatens a royal betrothal at Yungai Palace. | Original demo post |
| **The Moonbridge Vow** | Two ribbons and an unsigned ferry ledger test a promise at Moonbridge Ferry. | Devvit checks at 02:00 UTC (09:00 WIB) and publishes the episode once per installation. |

## How to play

1. Choose **Enter Court** and read both testimonies in either order. Use **Replay** to revisit a completed testimony.
2. Inspect the exhibit and open its detail control. Choose **Done Inspecting** to record the review.
3. Choose **Deliberate**. Sign in to Reddit, select a ruling, and confirm it with **Strike the Block**. You get one recorded ruling per post and case version.
4. Read your epilogue, compare rulings, and choose **Discuss on Reddit** to open the post’s comments. **Review Hearing** lets you revisit the case after voting.

Dialogue appears directly over the full-screen courtroom. If WebGL is unavailable, the hearing continues automatically without the 3D scene. Signed-out readers can review the case, and **Mute sound** silences the strike cue.

## Screenshots

![Full-screen dialogue at Moonbridge Ferry](public/court/evidence-courtroom.webp)

| Exhibit inspection | Community results |
| --- | --- |
| ![Seal inspection over the palace scene on mobile](public/court/evidence-exhibit.webp) | ![Moonbridge results with a local test vote](public/court/evidence-results.webp) |

These are local QA captures. The results use test votes.

## Development

Use Node.js 24 and run `npm ci`. The Devvit Web app uses Vite and Three.js in the client, and Hono, tRPC, and Devvit Redis on the server.

```sh
npm run test:types
npm run lint
npm run test:unit
npm run build
```

Use `npm run login` and `npm run dev` to start the configured Reddit playtest. A subreddit moderator can choose **Create a new post** for a fresh vote scope.

Hosted non-moderator QA and the 30 FPS target on physical Android and GPU-accelerated desktop hardware have not been verified.

## Credits

- The hearings, characters, environments, props, [feed poster](public/court/yungai-court.webp), emblem, and synthesized wooden strike are original work by the Imperial Docket contributors.
- The project began with Reddit’s Devvit Three.js starter; see the [starter license](LICENSE).
