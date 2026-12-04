import type { ResultsResponse } from '../../shared/api.ts';
import type { Case, Verdict } from '../../shared/case.ts';

export type ResultsStatus =
  | { kind: 'loading' }
  | { kind: 'failed' }
  | { kind: 'ready'; data: ResultsResponse };

export function renderResults(
  content: HTMLElement,
  caseData: Case,
  verdict: Verdict,
  status: ResultsStatus
): void {
  const ruling = document.createElement('h3');
  ruling.textContent = `Your ruling: ${verdict.label}`;
  const outcome = document.createElement('p');
  outcome.textContent = verdict.epilogue;
  const prompt = document.createElement('p');
  prompt.textContent = caseData.discussionPrompt;
  content.append(ruling, outcome);

  const summary = document.createElement('p');
  summary.setAttribute('role', 'status');
  if (status.kind !== 'ready') {
    summary.textContent =
      status.kind === 'loading'
        ? 'Loading community results…'
        : 'Community results could not load. Your ruling is on record.';
    content.append(summary, prompt);
    return;
  }

  const { total, counts } = status.data;
  const formatCount = new Intl.NumberFormat('en');
  summary.textContent =
    total === 1 ? '1 vote so far' : `${formatCount.format(total)} votes so far`;
  const distribution = document.createElement('ul');
  distribution.className = 'results-distribution';
  distribution.setAttribute('role', 'list');
  for (const option of caseData.verdicts) {
    const count =
      counts.find(({ verdictId }) => verdictId === option.id)?.count ?? 0;
    const percentage = Math.round((count / total) * 100);
    const item = document.createElement('li');
    const label = document.createElement('strong');
    label.textContent = option.label;
    const tally = document.createElement('span');
    tally.textContent = `${formatCount.format(count)} (${percentage}%)`;
    const bar = document.createElement('span');
    bar.className = 'results-bar';
    bar.style.setProperty('--share', `${(count / total) * 100}%`);
    bar.setAttribute('aria-hidden', 'true');
    item.append(label, tally, bar);
    if (option.id === verdict.id) {
      const marker = document.createElement('span');
      marker.className = 'results-marker';
      marker.textContent = 'Your ruling';
      item.append(marker);
    }
    distribution.append(item);
  }

  content.append(summary, distribution, prompt);
}
