import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import {
  context,
  createServer,
  getServerPort,
  reddit,
  redis,
} from '@devvit/web/server';
import { isAppOwnedPost } from './core/post';
import { createApi } from './routes/api';
import { forms } from './routes/forms';
import { menu } from './routes/menu';
import { episodeScheduler } from './routes/scheduler';
import { triggers } from './routes/triggers';

const app = new Hono();
const internal = new Hono();

internal.route('/menu', menu);
internal.route('/form', forms);
internal.route('/triggers', triggers);
internal.route('/scheduler', episodeScheduler);

app.route(
  '/api',
  createApi(() => {
    const { postId, postData, subredditId, userId } = context;
    return {
      postId,
      userId,
      postData,
      loadPostData: postId ? () => reddit.getPostData(postId) : undefined,
      isAppOwnedPost: postId
        ? () => isAppOwnedPost(postId, subredditId)
        : undefined,
      redis,
    };
  })
);
app.route('/internal', internal);

serve({
  fetch: app.fetch,
  createServer,
  port: getServerPort(),
});
