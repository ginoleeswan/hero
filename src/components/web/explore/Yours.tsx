// Everybody who is there because of you: who you were just looking at, who you have pressed the
// heart on, who you might like next. One shelf, and only the ones with anybody on them.
import { useState } from 'react';
import { Choices, Section, type Column } from '../character/parts';
import type { Pickable } from '../../ui/FaceTab';
import { PeopleRail } from './People';

const MOST = 16;

export function Yours({
  shelves,
  c,
  onMeet,
}: {
  shelves: { key: string; label: string; people: Pickable[] }[];
  c: Column;
  onMeet: (id: string, name: string) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const full = shelves.filter((s) => s.people.length > 0);
  const shelf = full.find((s) => s.key === picked) ?? full[0];
  if (!shelf) return null;
  return (
    <Section title={full.length > 1 ? 'Yours' : shelf.label} c={c}>
      <Choices
        options={full.map(({ key, label }) => ({ key, label }))}
        picked={shelf.key}
        onPick={setPicked}
        c={c}
      />
      <PeopleRail key={shelf.key} people={shelf.people.slice(0, MOST)} c={c} onMeet={onMeet} />
    </Section>
  );
}
