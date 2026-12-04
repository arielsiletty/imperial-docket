# Imperial Docket

![Imperial Docket emblem](public/court/imperial-emblem.webp)

Hear the court. Weigh the evidence. Make your ruling.

**The General’s Seal** is an original fictional hearing set in Yungai. A letter with a disputed seal threatens a royal betrothal. As magistrate, you decide how the court should proceed.

## How to play

1. Open [the original hearing post](https://www.reddit.com/r/imperial_docket_dev/comments/1ybwp3d/imperialdocket/) or find another hearing in the [test subreddit](https://www.reddit.com/r/imperial_docket_dev/), then choose **Enter Court**.
2. Read both testimonies in either order. Use **Continue** to advance and **Replay** to revisit a completed testimony.
3. Inspect the exhibit and open its detail control. Choose **Done Inspecting** to record the review.
4. Choose **Deliberate**, select a ruling, and sign in to Reddit to confirm it with **Strike the Block**. The confirmation becomes your one recorded ruling for this post and case version.
5. Read your epilogue, compare your ruling with the community, then choose **Discuss on Reddit** to return to the post’s comments. **Review Hearing** lets you revisit the testimony after voting.

**Text Mode** supports the full hearing, can be selected at any point, and is enabled automatically when WebGL is unavailable. Use **Mute sound** to silence the strike cue. Signed-out readers can review the case.

## Development

Use Node.js 24 and run `npm ci`. The Devvit Web app uses Vite and Three.js in the client, and Hono, tRPC, and Devvit Redis on the server.

```sh
npm run test:types
npm run lint
npm run test:unit
npm run build
```

Use `npm run login` and `npm run dev` to start the configured Reddit playtest. For an isolated vote test, a subreddit moderator can use **Create a new post** to open a fresh docket. Older posts created by Imperial Docket before case metadata was added open the original hearing automatically.

## Demo scope

Each hearing has five camera views. The dialogue panel sits over the full-screen court and grows as needed for evidence and results. Posts retain their own case and vote history.

| Hearing | Setting | Availability |
| --- | --- | --- |
| The General’s Seal | Yungai Palace | Original demo post |
| The Moonbridge Vow | Moonbridge Ferry after dark | Devvit checks at 02:00 UTC (09:00 WIB) and publishes the episode once per installation |

Hosted non-moderator QA and the 30 FPS target on physical Android and GPU-accelerated desktop hardware have not been verified.

## Screenshots

These local QA captures show courtroom staging, exhibit review, and results with test votes.

| Courtroom | Evidence | Community results |
| --- | --- | --- |
| ![The original palace courtroom](public/court/evidence-courtroom.webp) | ![The original disputed seal and exhibit detail](public/court/evidence-exhibit.webp) | ![The Text Mode results showing three local test votes](public/court/evidence-results.webp) |

![Moonbridge Ferry at night, the setting of The Moonbridge Vow](public/court/moonbridge.webp)

## Credits

- The hearings, characters, environments, props, [feed poster](public/court/yungai-court.webp), emblem, and synthesized wooden strike are original work by the Imperial Docket contributors.
- The project began with Reddit’s Devvit Three.js starter; see the [starter license](LICENSE).
