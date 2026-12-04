import type { Case } from '../case.ts';

export const moonbridgeVow: Case = {
  id: 'moonbridge-vow',
  version: 1,
  title: 'The Moonbridge Vow',
  teaser:
    'Two lovers tied ribbons to the same bridge. Only one ribbon was left there by choice.',
  setting: 'moonbridge',
  introLines: [
    'The Lantern Court sits tonight at Moonbridge Ferry. A matched pair of ribbons can reserve the last ferry for two people, but only when both names are entered willingly in the ledger. Boatwright Suyin and lantern keeper Jian dispute whether their passage was ever booked.',
  ],
  participants: [
    { id: 'suyin', name: 'Suyin, Boatwright', shortName: 'Suyin' },
    { id: 'jian', name: 'Jian, Lantern Keeper', shortName: 'Jian' },
  ],
  testimonies: [
    {
      participantId: 'suyin',
      cameraPreset: 'general',
      lines: [
        'I put a violet ribbon on the rail. I meant it as an invitation. I wanted Jian to ask me, in person, whether I was ready to leave.',
        'I have an apprenticeship here. I still love Jian. Neither fact gives the ferry office permission to turn my invitation into a departure.',
      ],
    },
    {
      participantId: 'jian',
      cameraPreset: 'prince',
      lines: [
        'I tied my blue ribbon before sunset. When I came back and found hers next to mine, I thought our plans were settled. I asked the clerk to hold both seats.',
        'The violet ribbon was loose when I found it. I tied it beside mine to keep it out of the river. I should have asked what she meant before I asked for two seats.',
      ],
    },
  ],
  evidence: [
    {
      id: 'E01',
      title: 'Two Ribbons at the Rail',
      cameraPreset: 'evidence',
      assetRef: 'moonbridge-ribbons',
      inspectLabel: 'Inspect the Ribbons',
      detailLabel: 'Knot and Ledger',
      description:
        'A blue ribbon and a violet ribbon hang from a single brass ring. The ferry ledger has Jian’s signature; the second signature line is blank.',
      detailText:
        'The ribbons share one knot. The violet ribbon carries a seam for hanging a lantern, but no separate fastening knot. The clerk noted that Jian requested two seats; there is no second entry or signature from Suyin.',
    },
  ],
  verdicts: [
    {
      id: 'release-the-seats',
      label: 'Release Both Seats',
      description:
        'Void the joint reservation and return both seats to the public queue.',
      epilogue:
        'The boat leaves with two travelers from the queue. Jian unties his own ribbon and hands Suyin hers. They walk back to the lantern stalls together. For the first time that evening, neither of them is watching the clock.',
    },
    {
      id: 'offer-separate-passage',
      label: 'Offer Separate Passage',
      description:
        'Let Jian book for himself and offer Suyin an independent choice.',
      epilogue:
        'Jian signs for one seat. Suyin stays on the bridge to begin her apprenticeship at dawn. Before the ferry pulls away, she asks for an address. Jian writes it on the back of his ticket and gives her the half he can spare.',
    },
    {
      id: 'reopen-the-ledger',
      label: 'Reopen the Ledger',
      description:
        'Hold the seats until the last bell and allow a fresh, jointly signed booking.',
      epilogue:
        'The clerk lays the ledger between them. They talk until the last bell. Suyin asks for a week, and Jian closes the ledger without signing. They agree to meet at the bridge again next market day, with no ribbons tied in advance.',
    },
  ],
  discussionPrompt:
    'Should the court protect the two seats, protect each person’s separate choice, or let the booking expire?',
};
