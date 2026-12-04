import { requestExpandedMode } from '@devvit/web/client';

document.querySelector('#enter-court')?.addEventListener('click', (event) => {
  if (event instanceof MouseEvent) requestExpandedMode(event, 'game');
});

async function loadPreview() {
  try {
    const response = await fetch('/api/case/preview', {
      signal: AbortSignal.timeout(6_000),
    });
    if (!response.ok) return;
    const data: unknown = await response.json();
    if (
      !data ||
      typeof data !== 'object' ||
      !('title' in data) ||
      typeof data.title !== 'string' ||
      !('teaser' in data) ||
      typeof data.teaser !== 'string'
    )
      return;
    const title = document.querySelector('#case-title');
    const teaser = document.querySelector('.case-teaser');
    const poster = document.querySelector('.court-poster');
    if (title) title.textContent = data.title;
    if (teaser) teaser.textContent = data.teaser;
    if (
      'setting' in data &&
      data.setting === 'moonbridge' &&
      poster instanceof HTMLImageElement
    ) {
      poster.src = '/court/moonbridge.webp';
    }
  } catch {
    // The inline invitation still opens the hearing after a preview outage.
  }
}

void loadPreview();
