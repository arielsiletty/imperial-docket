import type { Case } from '../case.ts';

export const generalsSeal: Case = {
  id: 'generals-seal',
  version: 1,
  title: 'The General’s Seal',
  teaser:
    'A sealed letter puts a royal betrothal in doubt. Hear both parties and decide whether the court can act on it.',
  introLines: [
    'A royal betrothal stays on record until the court processes a request signed by two witnesses. A letter requesting cancellation has reached the palace with both witness lines blank. The court will hear both parties under oath.',
  ],
  participants: [
    { id: 'lin-wei', name: 'General Lin Wei' },
    { id: 'zhao-ren', name: 'Prince Zhao Ren' },
  ],
  testimonies: [
    {
      participantId: 'lin-wei',
      cameraPreset: 'general',
      lines: [
        'I wrote the draft. I intended to file it after speaking to the Prince in person. I left it unsigned in my desk.',
        'I still wish to end the betrothal. I never pressed the palace seal into that wax. The court has my word in person today. Let me file my request before witnesses.',
      ],
    },
    {
      participantId: 'zhao-ren',
      cameraPreset: 'prince',
      lines: [
        'My steward found this letter at dawn. By breakfast, the palace was saying our betrothal had been dissolved.',
        'I brought the current palace seal for comparison. If the court acts on this letter today, the next household may find its future decided by a rumor. I ask the court to hold the request until we know more.',
      ],
    },
  ],
  evidence: [
    {
      id: 'E01',
      title: 'The Cancellation Letter',
      cameraPreset: 'evidence',
      assetRef: 'cancellation-letter',
      description:
        'Both witness lines are blank. A thin break crosses the edge of the wax impression. The current palace seal has an unbroken rim.',
      detailText:
        'The break appears in the letter’s wax impression. The same part of the current seal’s rim is intact. The keeper recorded that an older seal was retired after its rim chipped. Its return to storage was never recorded.',
    },
  ],
  verdicts: [
    {
      id: 'void-letter',
      label: 'Void the Letter',
      description:
        'Dismiss the disputed request. Lin Wei must start a fresh filing.',
      epilogue:
        'The clerk strikes the disputed request from the docket and sends a correction to the palace gates. The betrothal stays on record. Zhao Ren bows as the correction is read aloud. Lin Wei asks where to find two witnesses for a fresh filing. As the gates close, people in the city are still repeating the first story.',
    },
    {
      id: 'hold-inquiry',
      label: 'Open an Inquiry',
      description:
        'Secure the letter and pause this matter while the keeper of seals is summoned.',
      epilogue:
        'The clerk locks the letter in the evidence chest and summons the keeper to bring the seal register. Zhao Ren leaves the current seal on the desk for comparison. Lin Wei asks how soon the court will hear them again. The clerk can give her no date yet. The betrothal stays on record while the inquiry is open.',
    },
    {
      id: 'accept-fresh-request',
      label: 'Accept a Fresh Request',
      description:
        'Docket Lin Wei’s new application today and investigate the seal separately.',
      epilogue:
        'Lin Wei states her request in open court. Zhao Ren listens while the clerk reads it back to her. The clerk opens a fresh filing for two witnesses to sign, then locks the disputed letter away for a separate inquiry. Lin Wei leaves with a filing number. The betrothal stays on record until the court processes that filing.',
    },
  ],
  discussionPrompt:
    'What mattered most to your ruling: the missing witnesses, the broken impression, or Lin Wei’s sworn statement?',
};
