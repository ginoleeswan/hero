// A family's page, in the order anybody would ask: who they are, all of them on one tree, how
// any two of them are related, who was on the throne, and which family to go to next. The two
// big moments are on the dark, and everything there is to look through is on the beige.
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS, PAPER_TEXT, SURFACE } from '../../../constants/colors';
import { useKin, type Walker } from '../../../hooks/useFamilyWalk';
import type { UseHouseResult } from '../../../hooks/useHouse';
import { useHouseList } from '../../../hooks/useHouseList';
import { surnameOf, useHouseTree } from '../../../hooks/useHouseTree';
import { familiesNear } from '../../../lib/family/houses';
import { kinIn } from '../../../lib/family/kin';
import { reignsOf } from '../../../lib/family/reigns';
import { prefersReducedMotion } from '../../../lib/motion';
import { HousePicker } from '../../family/HousePicker';
import { INK } from '../../landing/light';
import { PaperSheet } from '../../ui/PaperSheet';
import { Text } from '../../ui/Text';
import { CallButton } from '../../landing/CallButton';
import { Face, walkerOf } from '../character/FamilyTree';
import { columnOf, More, Rail, Section } from '../character/parts';
import { PageEndCap } from '../PageEndCap';
import { TOPBAR_HEIGHT } from '../TopBar';
import { AskCard, Card, WayCard } from './Card';
import { Family, pictured } from './Families';
import { Opening } from './Opening';
import { Related, sayingOf } from './Related';
import { Throne } from './Throne';
import { Tree } from './Tree';

const FamilyWalk = lazy(() => import('../character/FamilyWalk').then((m) => ({ default: m.FamilyWalk }))); // prettier-ignore

/** With fewer than this, everybody is on the screen already. */
const MANY = 16;
/** How much of the foot of the screen a card has. */
const FOOT = 270;
const calmly = (): ScrollBehavior => (prefersReducedMotion() ? 'auto' : 'smooth');

export function HousePage({
  data,
  area,
  asked,
  withId,
  onAsk,
}: {
  data: UseHouseResult & { house: NonNullable<UseHouseResult['house']> };
  area: { width: number; height: number };
  /** Whoever the link was about, if it was about anybody. */
  asked: string | null;
  withId: string | null;
  /** So that whatever is on the screen can be sent to somebody. */
  onAsk: (focus: string | null, other: string | null) => void;
}) {
  const { house, members, links, focusId, dynasty } = data;
  const router = useRouter();
  const c = columnOf(area.width);
  const { wide } = c;
  const family = useHouseTree(house.name, members, links, focusId);
  const { houses } = useHouseList();
  const tint = house.sigil_tint ?? COLORS.orange;
  // Theirs, and not those of whichever family they married into.
  const reigns = useMemo(() => {
    const ours = surnameOf(house.name);
    return reignsOf(members.filter((m) => m.name.includes(ours)));
  }, [house.name, members]);
  const faces = useMemo(() => members.map((m) => m.id), [members]);
  const ids = useMemo(() => new Set(members.map((m) => m.id)), [members]);

  const [picked, setPicked] = useState<string | null>(asked && ids.has(asked) ? asked : null);
  const [finding, setFinding] = useState<'anybody' | 'a' | 'b' | 'other' | null>(null);
  /** Half of a question, waiting for whoever is pressed next. */
  const [asking, setAsking] = useState<string | null>(null);
  /** Whose own tree is open, over the page. */
  const [inside, setInside] = useState<string | null>(null);
  const kinOf = useKin(inside ?? picked);
  /** All of the way from one of them to another, lit on the tree. */
  const [way, setWay] = useState<{ who: ReadonlySet<string>; said: string; back: boolean } | null>(
    null,
  );
  const [near, setNear] = useState(false);
  /** Down past what is over the tree, where there is still a good deal of it to go. */
  const [deep, setDeep] = useState(false);
  /** Whoever was pressed last, to go back to. */
  const last = useRef<string | null>(asked);
  const tree = useRef<HTMLDivElement>(null);
  const related = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);

  const kin = useMemo(() => kinIn(family.people, links, family.ties.chosen), [family, links]);
  const drawn = useMemo(() => {
    const some = members.filter((m) => family.people.get(m.id)?.drawn).map((m) => m.id);
    return some.length > 1 ? some : members.map((m) => m.id);
  }, [members, family.people]);
  const first = useMemo(() => {
    const about = asked && ids.has(asked) ? asked : null;
    if (!about)
      return kin.first(focusId ? [focusId, ...drawn.filter((d) => d !== focusId)] : drawn);
    const b = withId && ids.has(withId) && withId !== about ? withId : kin.worth(about, drawn);
    return b ? { a: about, b } : null;
  }, [asked, withId, ids, focusId, drawn, kin]);
  const [two, setTwo] = useState(first);
  const answer = useMemo(() => (two ? kin.between(two.a, two.b) : null), [two, kin]);
  /** A link about two of them says how they are related before anything else. */
  const told = useMemo(() => {
    const it = first && withId === first.b ? kin.between(first.a, first.b) : null;
    return it && first ? { ids: it.ids, said: sayingOf(it, family, first.a, first.b) } : null;
  }, [first, withId, kin, family]);

  // Who was pressed is only said for as long as the tree is there to see them on.
  useEffect(() => {
    const el = tree.current;
    if (!el) return;
    const seen = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '-40% 0px -25% 0px' }); // prettier-ignore
    seen.observe(el);
    const over = new IntersectionObserver(([e]) => setDeep(!e.isIntersecting && e.boundingClientRect.top < 0)); // prettier-ignore
    if (tools.current) over.observe(tools.current);
    return () => {
      seen.disconnect();
      over.disconnect();
    };
  }, []);

  /** Clear of the card, which is at the foot of the screen. */
  const reveal = useCallback((id: string, always = false) => {
    const at = document.getElementById(`kin-${id}`)?.getBoundingClientRect();
    if (!at) return;
    const room = window.innerHeight - FOOT;
    if (!always && at.top > 90 && at.bottom + 50 < room) return;
    window.scrollBy({ top: at.top - Math.max(100, room * 0.45), behavior: calmly() });
  }, []);
  /** All of them at once if there is the room for it, or else from the first of them down. */
  const revealAll = (some: string[], pressed?: string) => {
    const at = some.flatMap(
      (id) => document.getElementById(`kin-${id}`)?.getBoundingClientRect() ?? [],
    );
    if (at.length === 0) return;
    const [top, bottom] = [Math.min(...at.map((r) => r.top)), Math.max(...at.map((r) => r.bottom)) + 50]; // prettier-ignore
    const spare = window.innerHeight - FOOT - TOPBAR_HEIGHT - (bottom - top);
    // It does not run off from under whoever has just pressed somebody.
    if (pressed && spare < 0) return reveal(pressed);
    if (pressed && top > TOPBAR_HEIGHT && bottom < window.innerHeight - FOOT) return;
    window.scrollBy({ top: top - TOPBAR_HEIGHT - Math.max(16, spare / 2), behavior: calmly() });
  };
  const pick = useCallback(
    (id: string | null) => {
      setWay(null);
      setAsking(null);
      setPicked(id);
      onAsk(id, null);
      if (id) {
        last.current = id;
        reveal(id);
      } else if (document.activeElement?.closest('.kin-card')) {
        // By the keyboard, back to whoever it was about.
        document.querySelector<HTMLElement>(`#kin-${CSS.escape(last.current ?? '')} .kin`)?.focus({ preventScroll: true }); // prettier-ignore
      }
    },
    [onAsk, reveal],
  );
  const find = (id: string) => {
    setWay(null);
    setPicked(id);
    onAsk(id, null);
    reveal(id, true);
  };
  const ask = (a: string, b: string | null) => {
    const other = b && b !== a ? b : kin.worth(a, drawn);
    if (!other) return;
    setTwo({ a, b: other });
    onAsk(a, other);
  };
  const show = ({ ids: some, said }: { ids: string[]; said: string }, pressed?: string) => {
    setPicked(null);
    setAsking(null);
    setWay({ who: new Set(some), said, back: !pressed });
    revealAll(some, pressed);
  };
  /** The two of them, asked about on the tree and answered there. */
  const compare = (a: string, b: string) => {
    setTwo({ a, b });
    onAsk(a, b);
    const it = kin.between(a, b);
    show({ ids: it?.ids ?? [a, b], said: sayingOf(it, family, a, b) }, b);
  };
  /** Whoever is pressed is who they are, or else the other half of what is being asked. */
  const press = (id: string | null) => {
    const about = asking ?? (way ? two?.a : null);
    if (id && about && id !== about) compare(about, id);
    else pick(id);
  };
  const surprise = () => {
    if (!two) return;
    const some = drawn.length > 2 ? drawn : members.map((m) => m.id);
    for (let i = 0; i < 40; i++) {
      const [a, b] = [0, 0].map(() => some[Math.floor(Math.random() * some.length)]);
      if (a !== b && !(a === two.a && b === two.b) && kin.between(a, b)?.relation) return ask(a, b);
    }
  };

  const others = useMemo(() => familiesNear(house, houses, pictured).slice(0, wide ? 4 : 8), [house, houses, wide]); // prettier-ignore
  const cardW = wide ? (c.column - 3 * 28) / 4 : 168;
  const open = (slug: string) => router.push(`/house/${slug}`);
  const many = members.length > MANY;
  const card = picked && near && !way && !asking ? picked : null;
  const own = inside ? (kinOf.family ?? (kinOf.lost ? data.relativesFrom(inside) : null)) : null;
  const walker = (id: string): Walker => {
    const who = family.people.get(id)!;
    return { ...walkerOf(who)!, name: who.full };
  };

  return (
    <View style={styles.page}>
      <Opening
        house={house}
        members={faces}
        count={members.length}
        dynasty={reigns.length > 0 ? { ...dynasty, crowned: reigns.length } : undefined}
        area={area}
        c={c}
        asked={asked && ids.has(asked) ? family.people.get(asked)!.name : null}
        told={told?.said}
        onFind={() => (told ? show(told) : asked && find(asked))}
        nameOf={(id) => family.people.get(id)?.name ?? ''}
        onPick={find}
      />
      <PaperSheet foot style={[styles.sheet, wide && styles.sheetWide]}>
        <Section title="The family tree" c={c} first>
          <View
            ref={tools as never}
            style={[styles.lead, wide && styles.leadWide, { paddingHorizontal: c.edge }]}
          >
            <Text style={styles.say}>
              {way
                ? 'Everybody from the one to the other.'
                : 'Press anybody to see who they come from, and who comes from them.'}
            </Text>
            {way ? (
              <More role="button" label="Show all of them" onPress={() => setWay(null)} />
            ) : (
              <View style={styles.tools}>
                {many ? (
                  <CallButton quiet paper tight role="button" icon="search" label="Find a name" onPress={() => setFinding('anybody')} /> /* prettier-ignore */
                ) : null}
                {focusId && family.people.has(focusId) ? (
                  <CallButton quiet paper tight role="button" icon="expand-outline" label={inside === focusId && !own ? 'Opening' : `${family.people.get(focusId)!.name}’s own tree`} onPress={() => setInside(focusId)} /> /* prettier-ignore */
                ) : null}
              </View>
            )}
          </View>
          <div ref={tree}>
            <Tree
              family={family}
              c={c}
              picked={way ? null : picked}
              onPick={press}
              lit={way?.who ?? null}
              asking={asking}
            />
          </div>
        </Section>
      </PaperSheet>
      {two && family.people.has(two.a) && family.people.has(two.b) ? (
        <div ref={related} style={{ scrollMarginTop: 60 }}>
          <View style={[styles.dark, wide && styles.darkWide]}>
            <Related
              family={family}
              c={c}
              a={two.a}
              b={two.b}
              kin={answer}
              onChange={setFinding}
              onSurprise={surprise}
              onSwap={() => ask(two.b, two.a)}
              onStop={(id) => ask(two.a, id)}
              onShow={() => {
                if (answer) show({ ids: answer.ids, said: sayingOf(answer, family, two.a, two.b) }); // prettier-ignore
              }}
            />
          </View>
        </div>
      ) : null}
      {reigns.length > 3 || others.length > 0 ? (
        <PaperSheet foot style={[styles.sheet, wide && styles.sheetWide]}>
          {reigns.length > 3 ? (
            <Throne reigns={reigns} family={family} c={c} tint={tint} onPick={find} first />
          ) : null}
          {others.length > 0 ? (
            <Section title="More families" c={c} first={reigns.length <= 3}>
              <Rail c={c} gap={wide ? 28 : 16}>
                {others.map((h) => (
                  <Family key={h.slug} house={h} w={cardW} onOpen={open} />
                ))}
              </Rail>
              <View style={{ paddingHorizontal: c.edge, marginTop: 24, alignItems: 'flex-start' }}>
                <More label="All of the families" onPress={() => router.push('/house')} />
              </View>
            </Section>
          ) : null}
        </PaperSheet>
      ) : null}
      <PageEndCap sheetFoot={false} />
      {card ? (
        <Card
          key={card}
          id={card}
          family={family}
          wide={wide}
          onMeet={() => router.push(`/character/${card}`)}
          onInside={() => setInside(card)}
          onAsk={() => {
            setPicked(null);
            setAsking(card);
          }}
          onClose={() => pick(null)}
        />
      ) : null}
      {asking && near ? (
        <AskCard
          who={family.people.get(asking)!}
          wide={wide}
          onName={() => setFinding('other')}
          onClose={() => pick(null)}
        />
      ) : null}
      {way && near && two ? (
        <WayCard
          said={way.said}
          about={family.people.get(two.a)!.name}
          wide={wide}
          onClose={() => setWay(null)}
          onBack={
            way.back
              ? () => {
                  setWay(null);
                  related.current?.scrollIntoView({ behavior: calmly(), block: 'start' });
                }
              : undefined
          }
        />
      ) : null}
      {many && near && deep && !card && !asking && !way && !finding && !inside ? (
        <div
          className="find-again"
          style={{
            position: 'fixed',
            zIndex: 29,
            left: 0,
            right: 0,
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)',
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <style>{AGAIN}</style>
          <CallButton
            solid
            tight
            role="button"
            icon="search"
            label="Find a name"
            onPress={() => setFinding('anybody')}
          />
        </div>
      ) : null}
      <HousePicker
        face={(id) => {
          const who = family.people.get(id);
          return who ? (
            <View style={styles.listed} aria-hidden>
              <Face who={walkerOf(who)!} w={34} looks="right" />
            </View>
          ) : null;
        }}
        mode={finding ? 'root' : null}
        title={finding === 'anybody' ? 'Find somebody' : 'Choose somebody'}
        members={members}
        excludeId={finding === 'other' ? asking : two && finding === 'a' ? two.b : two && finding === 'b' ? two.a : null} // prettier-ignore
        onClose={() => setFinding(null)}
        onPick={(id) => {
          setFinding(null);
          if (finding === 'anybody') find(id);
          else if (finding === 'other') asking && compare(asking, id);
          else if (two) ask(finding === 'a' ? id : two.a, finding === 'a' ? two.b : id);
        }}
      />
      {inside && own ? (
        <Suspense fallback={null}>
          <FamilyWalk
            start={walker(inside)}
            family={own}
            onClose={(at) => {
              setInside(null);
              // Back on the tree at whoever they had got to.
              if (at.id !== inside && family.people.has(at.id)) find(at.id);
            }}
            onMeet={(who) => {
              setInside(null);
              // So that coming back from there is to them, on the tree.
              if (family.people.has(who.id)) {
                last.current = who.id;
                setPicked(who.id);
                onAsk(who.id, null);
              }
              router.push(`/character/${who.id}`);
            }}
          />
        </Suspense>
      ) : null}
    </View>
  );
}

const AGAIN =
  '.find-again>*{pointer-events:auto;box-shadow:0 10px 30px rgba(11,24,30,.28)}' +
  '@media (prefers-reduced-motion:no-preference){.find-again{animation:find-again 260ms cubic-bezier(.2,.8,.2,1)}}' +
  '@keyframes find-again{from{transform:translateY(16px);opacity:0}}';

const styles = StyleSheet.create({
  page: { width: '100%', minHeight: '100lvh', backgroundColor: INK, overflowX: 'clip' } as object,
  sheet: { paddingTop: 32, paddingBottom: 48 },
  sheetWide: { paddingTop: 60, paddingBottom: 80 },
  dark: { paddingTop: 44, paddingBottom: 52, backgroundColor: SURFACE.ink },
  darkWide: { paddingTop: 76, paddingBottom: 88 },
  listed: { width: 34, height: 37 },
  lead: { gap: 16, marginBottom: 28, alignItems: 'flex-start' },
  leadWide: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  say: {
    maxWidth: 560,
    fontFamily: 'FlameSans-Regular',
    fontSize: 18,
    lineHeight: 26,
    color: PAPER_TEXT.muted,
  },
});
