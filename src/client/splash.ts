import { requestExpandedMode } from '@devvit/web/client';

document.querySelector('#enter-court')?.addEventListener('click', (event) => {
  if (event instanceof MouseEvent) requestExpandedMode(event, 'game');
});
