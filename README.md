# Imperial Docket

Hear the court. Weigh the evidence. Make your ruling.

**The General’s Seal** is an original fictional hearing set in Yungai. In the [Reddit playtest](https://www.reddit.com/r/imperial_docket_dev/?playtest=imperial-docket), choose **Enter Court**, hear both parties, inspect the cancellation letter, and issue a ruling. Signed-out readers can review the case. Sign in to cast a ruling and compare it with the community. **Text Mode** supports the full hearing and is also the fallback when WebGL is unavailable.

## Development

Use Node.js 24 and run `npm ci`. The Devvit Web app uses Vite and Three.js in the client, and Hono, tRPC, and Devvit Redis on the server.

```sh
npm run test:types
npm run lint
npm run test:unit
npm run build
```

Use `npm run login` and `npm run dev` to start the configured Reddit playtest. For an isolated vote test, a subreddit moderator can use **Create a new post** to open a fresh docket. Older posts created by Imperial Docket before case metadata was added open the original hearing automatically.

## Credits

The case, procedural courtroom, characters, props, feed poster (`public/court/yungai-court.webp`), and synthesized wooden strike are original work by the Imperial Docket contributors.
