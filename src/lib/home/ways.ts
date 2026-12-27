// The ways into everybody: whole worlds, each with somebody from it at the door, and kinds of
// character. Whoever stands for one of them stands for only one.

/** A slug in constants/publishers, and who is in front of it. */
export const WORLDS: readonly { slug: string; who: string }[] = [
  { slug: 'marvel', who: '620' },
  { slug: 'dc', who: '720' },
  { slug: 'star-wars', who: '208' },
  { slug: 'nintendo', who: 'h_850dd0ee-0b63-44bd-8936-da706517d07a' },
  { slug: 'disney', who: 'h_966cee59-cdc6-4cc3-ad92-e65faa72c019' },
  { slug: 'shueisha', who: '289' },
  { slug: 'image', who: 'cv-3381' },
  { slug: 'dark-horse', who: '322' },
  { slug: 'looney-tunes', who: 'cv-2860' },
  { slug: 'sega', who: 'cv-45343' },
];

/** A slug in BROWSE_PODS, and whose face it has. */
export const KIND_FACES: Record<string, string> = {
  villain: '370',
  strongest: '332',
  anime: 'cv-47924',
  'video-games': 'cv-40491',
  horror: 'cv-46825',
  'franchise-icons': '352',
  mythology: '659',
  aliens: '526',
  magic: '310',
  xmen: '638',
  'anti-heroes': '530',
  'most-intelligent': '405',
};
