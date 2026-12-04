import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { attachLegacyHearing, createPost } from '../core/post';

export const menu = new Hono();

menu.post('/post-repair', async (c) => {
  try {
    const attached = await attachLegacyHearing();
    return c.json<UiResponse>({
      showToast: attached
        ? 'Hearing attached. Reopen the court to play.'
        : 'This post already has hearing metadata or is not owned by this app.',
    });
  } catch {
    console.error('Could not attach the hearing to the post.');
    return c.json<UiResponse>({
      showToast: 'Could not attach the hearing. Try again.',
    });
  }
});

menu.post('/post-create', async (c) => {
  try {
    const post = await createPost();

    return c.json<UiResponse>(
      {
        navigateTo: `https://www.reddit.com${post.permalink}`,
      },
      200
    );
  } catch {
    console.error('Could not create a hearing post.');
    return c.json<UiResponse>(
      {
        showToast: 'Failed to create post',
      },
      400
    );
  }
});

menu.post('/example-form', async (c) => {
  return c.json<UiResponse>(
    {
      showForm: {
        name: 'exampleForm',
        form: {
          title: 'Example form',
          fields: [{ name: 'message', label: 'Message', type: 'string' }],
        },
      },
    },
    200
  );
});
