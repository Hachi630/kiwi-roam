import list from './animals.json';

export type Rarity = 'common' | 'uncommon' | 'rare';
export type AnimalTag = 'bird' | 'sea' | 'other';

export type Animal = {
  id: string;
  /** Te reo Māori name, shown as the title in every language. */
  mi: string;
  sci: string[];
  rarity: Rarity;
  tags: AnimalTag[];
};

const MI: Record<string, string> = {
  tui: 'Tūī',
  kereru: 'Kererū',
  piwakawaka: 'Pīwakawaka',
  korimako: 'Korimako',
  miromiro: 'Miromiro',
  pukeko: 'Pūkeko',
  putangitangi: 'Pūtangitangi',
  kotare: 'Kōtare',
  kekeno: 'Kekeno',
  kea: 'Kea',
  kaka: 'Kākā',
  toutouwai: 'Toutouwai',
  weka: 'Weka',
  ruru: 'Ruru',
  korora: 'Kororā',
  takapu: 'Tākapu',
  titiwai: 'Titiwai',
  weta: 'Wētā',
  kiwi: 'Kiwi',
  hoiho: 'Hoiho',
  whio: 'Whio',
  whakahao: 'Whakahao',
  tupoupou: 'Tūpoupou',
  tuatara: 'Tuatara',
};

/** Shared with scripts/build_wildlife.py through animals.json. */
export const ANIMALS: Animal[] = (list as Omit<Animal, 'mi'>[]).map((a) => ({ ...a, mi: MI[a.id] ?? a.id }));
export const ANIMAL_BY_ID = new Map(ANIMALS.map((a) => [a.id, a]));
