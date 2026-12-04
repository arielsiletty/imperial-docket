# Imperial Docket

Hear the court. Weigh the evidence. Make your ruling.

**The General’s Seal** is an original fictional hearing set in Yungai. A letter with a disputed seal threatens a royal betrothal. As magistrate, you decide how the court should proceed.

## How to play

1. In the [Reddit test subreddit](https://www.reddit.com/r/imperial_docket_dev/?playtest=imperial-docket), open the hearing post and choose **Enter Court**.
2. Read both testimonies in either order. Use **Continue** to advance and **Replay** to revisit a completed testimony.
3. Choose **Inspect the Letter** and use **Wax Impression** to examine the seal. Choose **Done Inspecting** to record the review.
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

This build includes one hearing and five courtroom camera views. The same post stays available for replay. Additional episodes are planned. Hosted non-moderator QA and the 30 FPS target on physical Android and GPU-accelerated desktop hardware have not been verified.

## Credits

- The case, characters, procedural courtroom and props, [feed poster](public/court/yungai-court.webp), and synthesized wooden strike are original work by the Imperial Docket contributors.
- The project began with Reddit’s Devvit Three.js starter; see the [starter license](LICENSE).
