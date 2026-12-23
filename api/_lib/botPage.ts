// Pure builders for the search-crawler character pages. Search engines hitting
// /character/:id (matched by user-agent rewrites in vercel.json) get this fully
// rendered HTML instead of the empty SPA shell, so the ~22k catalogue pages are
// actually indexable. Social link-preview bots keep the lighter share-meta
// route; humans never land here.
//
// Kept free of runtime deps (like shareMeta.ts) so it's unit-testable under
// jest and safe to bundle into the RN-free Vercel functions in api/.
import { SITE_URL } from '../../src/constants/site';
import { universeHref } from '../../src/constants/universeBrands';
import { escapeHtml, vsShareLine } from './shareMeta';

/** The hero columns the bot page renders. Subset of the heroes Row. */
export type BotHero = {
  id: string;
  name: string;
  full_name: string | null;
  aliases: string[] | null;
  alignment: string | null;
  publisher: string | null;
  franchise: string | null;
  description: string | null;
  summary: string | null;
  first_appearance: string | null;
  occupation: string | null;
  place_of_birth: string | null;
  race: string | null;
  gender: string | null;
  height_metric: string | null;
  weight_metric: string | null;
  base: string | null;
  creators: string[] | null;
  teams: string[] | null;
  powers: string[] | null;
  intelligence: number | null;
  strength: number | null;
  speed: number | null;
  durability: number | null;
  power: number | null;
  combat: number | null;
  portrait_url: string | null;
  image_url: string | null;
  // Entity anchors for JSON-LD `sameAs` — ties the page to its Knowledge-Graph
  // node so Google/answer-engines recognise the character as a known entity.
  wikidata_qid: string | null;
  enwiki_title: string | null;
};

/** Build the schema.org `sameAs` list — the external authorities that identify
 *  this character. Wikidata is the Knowledge-Graph hub; the English-Wikipedia
 *  article is the human-readable anchor. Empty when the hero has neither. */
export function entitySameAs(hero: Pick<BotHero, 'wikidata_qid' | 'enwiki_title'>): string[] {
  const out: string[] = [];
  const qid = hero.wikidata_qid?.trim();
  if (qid && /^Q\d+$/.test(qid)) out.push(`https://www.wikidata.org/wiki/${qid}`);
  const title = hero.enwiki_title?.trim();
  if (title) {
    // MediaWiki canonical form: spaces → underscores, then percent-encode.
    out.push(`https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`);
  }
  return out;
}

export type RelatedLite = { id: string; name: string };

export type BotHeroRelations = {
  allies: RelatedLite[];
  enemies: RelatedLite[];
  teammates: RelatedLite[];
};

/** Somebody in a character's family. `role` is what they are to that character: "father, deceased". */
export type BotKin = { name: string; role: string | null; related_hero_id: string | null };

/** What Mythique knows that the sites it learned the rest from do not say in one place. */
export type BotHeroExtras = {
  family: BotKin[];
  houses: { slug: string; name: string }[];
  titles: { id: string; title: string; year: number | null }[];
  facts: { kind: string; content: string; subject: string | null; position: number | null }[];
};

const NO_EXTRAS: BotHeroExtras = { family: [], houses: [], titles: [], facts: [] };

/** ComicVine descriptions arrive as HTML — reduce to plain text for meta/body. */
export function stripHtml(s: string | null | undefined): string {
  if (!s) return '';
  return s
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** /universe browse link for a publisher, or null when it isn't browsable.
 *  Delegates to the shared canonicaliser so character bot pages link universes
 *  by the SAME URL the app and sitemap use (registered brands by stable slug,
 *  others by encoded raw name) — no duplicate /universe/<raw> vs /universe/<slug>
 *  competing for the same content. */
export function universePath(publisher: string | null | undefined): string | null {
  return universeHref(publisher);
}

function heroLink(h: RelatedLite): string {
  return `<a href="/character/${encodeURIComponent(h.id)}">${escapeHtml(h.name)}</a>`;
}

function factRow(label: string, value: string | null | undefined): string {
  const v = value?.trim();
  if (!v || v === '-') return '';
  return `<tr><th scope="row">${escapeHtml(label)}</th><td>${escapeHtml(v)}</td></tr>`;
}

function section(title: string, inner: string): string {
  if (!inner) return '';
  return `<section><h2>${escapeHtml(title)}</h2>${inner}</section>`;
}

/** As much of it as fits, to the end of a sentence where there is one. */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const stop = cut.lastIndexOf('. ');
  return stop > max / 2 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/** Only the paragraphs: a ComicVine article opens on a heading and a picture's caption. */
function prose(html: string | null | undefined): string {
  if (!html) return '';
  return stripHtml(
    html.replace(/<(h[1-6]|figure|figcaption|table|aside|ul|ol)\b[^>]*>[\s\S]*?<\/\1>/gi, ' '),
  ).replace(/ ([.,;:!?])/g, '$1');
}

/**
 * Who they are, in a paragraph. The article itself is not here: people read it at /biography,
 * the page this one stands in for never had it, and to a search engine four thousand characters
 * of somebody else's article make this a copy of theirs.
 */
function aboutText(hero: BotHero): string {
  const short = stripHtml(hero.summary);
  if (short.length >= 160) return short;
  return [short, clip(prose(hero.description), 500)].filter(Boolean).join(' ');
}

const and = (names: string[]) => names.join(' and ');

/** What is on the page, by name, so that no two of them say the same. */
export function metaDescription(
  hero: BotHero,
  rel: BotHeroRelations = { allies: [], enemies: [], teammates: [] },
  extras: BotHeroExtras = NO_EXTRAS,
): string {
  const names = (list: RelatedLite[]) => and(list.slice(0, 2).map((h) => h.name));
  const has = [
    typeof hero.strength === 'number' ? 'power stats' : '',
    rel.enemies.length > 0 ? `enemies like ${names(rel.enemies)}` : '',
    rel.allies.length > 0 ? `allies like ${names(rel.allies)}` : '',
    extras.family.length > 0 || extras.houses.length > 0 ? 'a family tree' : '',
    extras.titles.length > 0 ? 'films, shows and games' : '',
  ].filter(Boolean);
  if (has.length < 2) {
    const text = aboutText(hero);
    if (text) return clip(text, 300);
    const uni = hero.publisher ? `${hero.publisher} · ` : '';
    return `${uni}Powers, stats, allies, enemies and every appearance of ${hero.name} on Mythique.`;
  }
  const real = hero.full_name?.trim();
  const who = real && real !== hero.name ? `${hero.name} (${real})` : hero.name;
  const from = hero.publisher ? ` from ${hero.publisher}` : '';
  return `${who}${from}: ${has.slice(0, -1).join(', ')} and ${has[has.length - 1]}.`;
}

/** JSON-LD: ProfilePage + Person main entity + breadcrumbs. Serialized with
 *  `<` escaped so hero-controlled text can never close the script tag. */
function jsonLd(hero: BotHero, description: string): string {
  const image = hero.portrait_url ?? hero.image_url ?? undefined;
  const person: Record<string, unknown> = {
    '@type': 'Person',
    name: hero.name,
    url: `${SITE_URL}/character/${encodeURIComponent(hero.id)}`,
  };
  if (description) person.description = description;
  if (image) person.image = image;
  const alts = [hero.full_name, ...(hero.aliases ?? [])].filter(
    (a): a is string => !!a && a.trim() !== '' && a !== hero.name,
  );
  if (alts.length > 0) person.alternateName = alts.slice(0, 10);
  const sameAs = entitySameAs(hero);
  if (sameAs.length > 0) person.sameAs = sameAs;
  const crumbs = [
    { '@type': 'ListItem', position: 1, name: 'Mythique', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Characters', item: `${SITE_URL}/search` },
    { '@type': 'ListItem', position: 3, name: hero.name },
  ];
  return serializeLd({
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    mainEntity: person,
    breadcrumb: { '@type': 'BreadcrumbList', itemListElement: crumbs },
  });
}

const STATS: [keyof BotHero, string][] = [
  ['intelligence', 'Intelligence'],
  ['strength', 'Strength'],
  ['speed', 'Speed'],
  ['durability', 'Durability'],
  ['power', 'Power'],
  ['combat', 'Combat'],
];

function statsTable(hero: BotHero): string {
  const rows = STATS.map(([key, label]) => {
    const v = hero[key];
    return typeof v === 'number' ? `<tr><th scope="row">${label}</th><td>${v}/100</td></tr>` : '';
  }).join('');
  return rows ? `<table>${rows}</table>` : '';
}

function relationList(heroes: RelatedLite[]): string {
  if (heroes.length === 0) return '';
  return `<ul>${heroes.map((h) => `<li>${heroLink(h)}</li>`).join('')}</ul>`;
}

function list(items: string[]): string {
  return items.length > 0 ? `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>` : '';
}

/** Everybody related to them and how, and the tree they are all in. */
function familyList({ family, houses }: BotHeroExtras): string {
  const kin = family.map(({ name, role, related_hero_id: id }) => {
    const who = id ? heroLink({ id, name }) : escapeHtml(name);
    return role ? `${who}: ${escapeHtml(role)}` : who;
  });
  const trees = houses.map(
    (h) =>
      `<p><a href="/house/${encodeURIComponent(h.slug)}">${escapeHtml(h.name)} family tree</a></p>`,
  );
  return list(kin) + trees.join('');
}

/** Once each: a game on two databases, or a film and the game of it, read as the same line twice. */
function titleList(titles: BotHeroExtras['titles']): string {
  const lines = new Map<string, string>();
  for (const t of titles) {
    const line = `${t.title}${t.year ? ` (${t.year})` : ''}`;
    if (!lines.has(line)) {
      lines.set(line, `<a href="/title/${encodeURIComponent(t.id)}">${escapeHtml(line)}</a>`);
    }
  }
  return list([...lines.values()]);
}

/** "Batman vs Joker — who wins?" links into /compare for the top enemies. */
function versusLinks(hero: BotHero, enemies: RelatedLite[]): string {
  if (enemies.length === 0) return '';
  const items = enemies
    .slice(0, 3)
    .map(
      (e) =>
        `<li><a href="/compare/${encodeURIComponent(hero.id)}/${encodeURIComponent(e.id)}">` +
        `${escapeHtml(hero.name)} vs ${escapeHtml(e.name)} — who wins?</a></li>`,
    )
    .join('');
  return `<ul>${items}</ul>`;
}

// Just enough style that a stray human (or a rendered-page inspection tool)
// sees a readable document. Bots read the markup either way.
const PAGE_CSS =
  'body{font-family:system-ui,sans-serif;max-width:44rem;margin:0 auto;padding:1.5rem;' +
  'background:#f5ebdc;color:#221c14;line-height:1.55}img{max-width:16rem;height:auto}' +
  'table{border-collapse:collapse}th{text-align:left;padding-right:1rem}a{color:#8a5a00}';

const FOOTER =
  `<footer><p><a href="/explore">Explore more characters on Mythique</a> · ` +
  `<a href="/">Mythique — every universe, every icon</a></p></footer>`;

type DocSpec = {
  title: string;
  description: string;
  /** Site-absolute canonical path, e.g. "/character/h_abc". */
  path: string;
  ogImage: string;
  ogType: string;
  /** Pre-serialized JSON-LD (already `<`-escaped). */
  jsonLd: string;
  body: string;
};

/** Shared document shell: full head (canonical + OG), JSON-LD, styled body.
 *  No meta-refresh — search engines must index these URLs, not follow a redirect. */
function buildDoc(spec: DocSpec): string {
  const t = escapeHtml(spec.title);
  const d = escapeHtml(spec.description);
  const url = `${SITE_URL}${spec.path}`;
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
<meta name="description" content="${d}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="${escapeHtml(spec.ogType)}">
<meta property="og:site_name" content="Mythique">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${escapeHtml(spec.ogImage)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${spec.jsonLd}</script>
<style>${PAGE_CSS}</style>
</head><body>
${spec.body}
</body></html>`;
}

/** Serialize JSON-LD with `<` escaped so page-data text can never close the script tag. */
function serializeLd(doc: Record<string, unknown>): string {
  return JSON.stringify(doc).replace(/</g, '\\u003c');
}

/**
 * The full crawlable character page: complete head (canonical + OG, matching
 * the share-meta card), JSON-LD, and a semantic body with dense internal links
 * (allies, enemies, versus matchups, universe) so crawlers can walk the graph.
 * No meta-refresh — search engines must index this URL, not follow a redirect.
 */
export function buildCharacterBotPage(
  hero: BotHero,
  rel: BotHeroRelations,
  extras: BotHeroExtras = NO_EXTRAS,
): string {
  const name = escapeHtml(hero.name);
  const desc = metaDescription(hero, rel, extras);
  const img = hero.portrait_url ?? hero.image_url;
  const about = aboutText(hero);
  const uniPath = universePath(hero.publisher);
  const universe = hero.publisher
    ? uniPath
      ? `<a href="${escapeHtml(uniPath)}">${escapeHtml(hero.publisher)}</a>`
      : escapeHtml(hero.publisher)
    : '';

  const facts = [
    factRow('Full name', hero.full_name),
    factRow('Alignment', hero.alignment),
    factRow('First appearance', hero.first_appearance),
    factRow('Occupation', hero.occupation),
    factRow('Place of birth', hero.place_of_birth),
    factRow('Species', hero.race),
    factRow('Gender', hero.gender),
    factRow('Height', hero.height_metric),
    factRow('Weight', hero.weight_metric),
    factRow('Base', hero.base),
    factRow('Creators', hero.creators?.join(', ')),
    factRow('Teams', hero.teams?.join(', ')),
    factRow('Aliases', hero.aliases?.join(', ')),
  ].join('');

  const told = [...extras.facts].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const known = told.filter((f) => f.kind === 'did_you_know');
  const era = told.find((f) => f.kind === 'era_summary')?.content;
  const how = new Map(
    told.filter((f) => f.kind === 'power_explainer').map((f) => [f.subject, f.content]),
  );
  const powers =
    hero.powers && hero.powers.length > 0
      ? `<ul>${hero.powers
          .map((p) => {
            const does = how.get(p);
            return `<li>${escapeHtml(p)}${does ? `: ${escapeHtml(does)}` : ''}</li>`;
          })
          .join('')}</ul>`
      : '';

  const body = [
    `<header><h1>${name}</h1>`,
    universe || hero.franchise
      ? `<p>${[universe, hero.franchise ? escapeHtml(hero.franchise) : '']
          .filter(Boolean)
          .join(' · ')}</p>`
      : '',
    `</header>`,
    img ? `<img src="${escapeHtml(img)}" alt="${name} portrait">` : '',
    section('About', [about, era].map((t) => (t ? `<p>${escapeHtml(t)}</p>` : '')).join('')),
    facts ? section('Profile', `<table>${facts}</table>`) : '',
    section('Power stats', statsTable(hero)),
    powers ? section('Powers', powers) : '',
    section(`Did you know?`, list(known.map((f) => escapeHtml(f.content)))),
    section('Enemies', relationList(rel.enemies)),
    section('Allies', relationList(rel.allies)),
    section('Teammates', relationList(rel.teammates)),
    section(`${hero.name}’s family`, familyList(extras)),
    section('Films, shows and games', titleList(extras.titles)),
    section('Matchups', versusLinks(hero, rel.enemies)),
    FOOTER,
  ].join('\n');

  return buildDoc({
    title: `${hero.name} — Powers, Stats, Allies & Enemies | Mythique`,
    description: desc,
    path: `/character/${encodeURIComponent(hero.id)}`,
    // The portrait, not /api/og. Only SEARCH crawlers reach this page (social
    // bots get share-meta, which keeps the generated card), and search engines
    // don't show social cards — but they do fetch og:image. Pointing it at
    // /api/og made every crawled character cost a second, far heavier function
    // run (satori + resvg) on top of this one: across ~34k characters, that is
    // the shape of the Nov 16-19 burst that exhausted the Hobby Active CPU quota.
    ogImage: img ?? `${SITE_URL}/og.png`,
    ogType: 'profile',
    jsonLd: jsonLd(hero, desc),
    body,
  });
}

/** The title columns the bot page renders. Subset of the titles Row. */
export type BotTitle = {
  id: string;
  title: string;
  media_type: string;
  year: number | null;
  release_date: string | null;
  runtime: number | null;
  vote_average: number | null;
  overview: string | null;
  poster_url: string | null;
};

/**
 * Crawlable title (film/TV) page: overview, key facts, and — the graph value —
 * links to every catalogue character appearing in it.
 */
export function buildTitleBotPage(t: BotTitle, characters: RelatedLite[]): string {
  const isTv = t.media_type === 'tv';
  const label = isTv ? 'TV series' : 'Film';
  const yearSuffix = t.year ? ` (${t.year})` : '';
  const desc =
    stripHtml(t.overview) ||
    `${label} — every character from ${t.title} on Mythique, with powers, stats and matchups.`;
  const facts = [
    factRow('Type', label),
    factRow('Release date', t.release_date),
    factRow('Runtime', t.runtime ? `${t.runtime} min` : null),
    factRow('Rating', typeof t.vote_average === 'number' ? `${t.vote_average}/10` : null),
  ].join('');
  const ld: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': isTv ? 'TVSeries' : 'Movie',
    name: t.title,
    url: `${SITE_URL}/title/${encodeURIComponent(t.id)}`,
  };
  if (desc) ld.description = desc;
  if (t.poster_url) ld.image = t.poster_url;
  if (t.release_date) ld.datePublished = t.release_date;
  const body = [
    `<header><h1>${escapeHtml(t.title)}${escapeHtml(yearSuffix)}</h1><p>${label}</p></header>`,
    t.poster_url
      ? `<img src="${escapeHtml(t.poster_url)}" alt="${escapeHtml(t.title)} poster">`
      : '',
    desc ? section('About', `<p>${escapeHtml(desc)}</p>`) : '',
    facts ? section('Details', `<table>${facts}</table>`) : '',
    section('Characters', relationList(characters)),
    FOOTER,
  ].join('\n');
  return buildDoc({
    title: `${t.title}${yearSuffix} — Characters & Details | Mythique`,
    description: desc.length > 300 ? `${desc.slice(0, 297)}…` : desc,
    path: `/title/${encodeURIComponent(t.id)}`,
    ogImage: t.poster_url ?? `${SITE_URL}/og.png`,
    ogType: isTv ? 'video.tv_show' : 'video.movie',
    jsonLd: serializeLd(ld),
    body,
  });
}

/** The team columns the bot page renders. Subset of the teams Row. */
export type BotTeam = {
  id: string;
  name: string;
  publisher: string | null;
  member_count: number;
};

/** Crawlable team page: roster links into the character graph. */
export function buildTeamBotPage(team: BotTeam, members: RelatedLite[]): string {
  const uniPath = universePath(team.publisher);
  const universe = team.publisher
    ? uniPath
      ? `<a href="${escapeHtml(uniPath)}">${escapeHtml(team.publisher)}</a>`
      : escapeHtml(team.publisher)
    : '';
  const desc =
    `${team.name} — team roster, members and universe on Mythique.` +
    (team.member_count > 0 ? ` ${team.member_count} known members.` : '');
  const ld: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `${team.name} — Mythique`,
    url: `${SITE_URL}/team/${encodeURIComponent(team.id)}`,
    description: desc,
  };
  if (members.length > 0) {
    ld.mainEntity = {
      '@type': 'ItemList',
      name: `${team.name} members`,
      itemListElement: members.map((m, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: m.name,
        url: `${SITE_URL}/character/${encodeURIComponent(m.id)}`,
      })),
    };
  }
  const body = [
    `<header><h1>${escapeHtml(team.name)}</h1>${universe ? `<p>${universe}</p>` : ''}</header>`,
    section(
      'Profile',
      `<table>${factRow(
        'Known members',
        team.member_count > 0 ? String(team.member_count) : null,
      )}${factRow('Universe', team.publisher)}</table>`,
    ),
    section('Members', relationList(members)),
    FOOTER,
  ].join('\n');
  return buildDoc({
    title: `${team.name} — Members & Roster | Mythique`,
    description: desc,
    path: `/team/${encodeURIComponent(team.id)}`,
    ogImage: `${SITE_URL}/og.png`,
    ogType: 'website',
    jsonLd: serializeLd(ld),
    body,
  });
}

/** Below this a percentage is one or two people, so the numbers do the talking. */
const ENOUGH_VOTES = 20;

/** "Superman leads Batman in 5 of 6 power stats." Empty when they have none to compare. */
function statLead(a: BotHero, b: BotHero): string {
  const both = STATS.map(([key]) => [a[key], b[key]]).filter(
    (s): s is [number, number] => typeof s[0] === 'number' && typeof s[1] === 'number',
  );
  if (both.length === 0) return '';
  const forA = both.filter(([x, y]) => x > y).length;
  const forB = both.filter(([x, y]) => y > x).length;
  if (forA === forB) return `${a.name} and ${b.name} are level on power stats.`;
  const [ahead, behind, n] = forA > forB ? [a, b, forA] : [b, a, forB];
  return `${ahead.name} leads ${behind.name} in ${n} of ${both.length} power stats.`;
}

/**
 * Crawlable versus page — targets the "X vs Y who would win" query space.
 * Stat-by-stat table, community tally, and onward matchup links. /compare/a/b
 * and /compare/b/a render the same comparison, so the canonical uses the
 * sorted-id order — both URLs declare one indexable page.
 */
export function buildVsBotPage(
  a: BotHero,
  b: BotHero,
  tally: { votesA: number; votesB: number },
  moreOpponents: { forA: RelatedLite[]; forB: RelatedLite[] },
  verdict: string | null = null,
): string {
  const [cA, cB] = [a, b].sort((x, y) => (x.id < y.id ? -1 : 1));
  const titleText = `${a.name} vs ${b.name} — Who Would Win? | Mythique`;
  const lead = statLead(a, b);
  const desc =
    tally.votesA + tally.votesB >= ENOUGH_VOTES
      ? vsShareLine(a.name, b.name, tally.votesA, tally.votesB)
      : [
          `Who would win, ${a.name} or ${b.name}?`,
          lead,
          `Compare them side by side${verdict ? ', read the verdict' : ''} and vote.`,
        ]
          .filter(Boolean)
          .join(' ');
  const fighter = (h: BotHero) => {
    const who = clip(aboutText(h), 260);
    return `<li>${heroLink(h)}${who ? `: ${escapeHtml(who)}` : ''}</li>`;
  };
  const statRows = STATS.map(([key, label]) => {
    const va = a[key];
    const vb = b[key];
    if (typeof va !== 'number' && typeof vb !== 'number') return '';
    const cell = (v: unknown) => (typeof v === 'number' ? `${v}/100` : '—');
    return `<tr><th scope="row">${label}</th><td>${cell(va)}</td><td>${cell(vb)}</td></tr>`;
  }).join('');
  const statsTableHtml = statRows
    ? `<table><tr><th></th><th>${escapeHtml(a.name)}</th><th>${escapeHtml(
        b.name,
      )}</th></tr>${statRows}</table>`
    : '';
  const total = tally.votesA + tally.votesB;
  const tallyLine =
    total > 0
      ? `<p>Community votes: ${escapeHtml(a.name)} ${tally.votesA} — ${
          tally.votesB
        } ${escapeHtml(b.name)}.</p>`
      : `<p>No votes yet — <a href="/compare/${encodeURIComponent(a.id)}/${encodeURIComponent(
          b.id,
        )}">cast the first vote on Mythique</a>.</p>`;
  const more = [
    ...moreOpponents.forA
      .filter((o) => o.id !== b.id)
      .slice(0, 3)
      .map((o) => ({ hero: a, opp: o })),
    ...moreOpponents.forB
      .filter((o) => o.id !== a.id)
      .slice(0, 3)
      .map((o) => ({ hero: b, opp: o })),
  ]
    .map(
      ({ hero, opp }) =>
        `<li><a href="/compare/${encodeURIComponent(hero.id)}/${encodeURIComponent(opp.id)}">` +
        `${escapeHtml(hero.name)} vs ${escapeHtml(opp.name)} — who wins?</a></li>`,
    )
    .join('');
  const body = [
    `<header><h1>${escapeHtml(a.name)} vs ${escapeHtml(b.name)}</h1>${tallyLine}</header>`,
    section(
      'Who would win?',
      [verdict, lead].map((t) => (t ? `<p>${escapeHtml(t)}</p>` : '')).join(''),
    ),
    section('Stat by stat', statsTableHtml),
    section('The fighters', `<ul>${fighter(a)}${fighter(b)}</ul>`),
    section('More matchups', more ? `<ul>${more}</ul>` : ''),
    FOOTER,
  ].join('\n');
  const canonicalUrl = `${SITE_URL}/compare/${encodeURIComponent(cA.id)}/${encodeURIComponent(
    cB.id,
  )}`;
  return buildDoc({
    title: titleText,
    description: desc,
    path: `/compare/${encodeURIComponent(cA.id)}/${encodeURIComponent(cB.id)}`,
    // Static image, not /api/og — see buildCharacterBotPage. Matchup pairs are
    // the larger crawl surface, so an image render per pair costs even more.
    ogImage: a.portrait_url ?? a.image_url ?? `${SITE_URL}/og.png`,
    ogType: 'website',
    // WebPage + FAQPage: the FAQ targets the "who would win, X vs Y?" query
    // directly (People-Also-Ask / featured-snippet real estate) with a factual,
    // data-backed answer — this matchup content is unique to Mythique.
    jsonLd: serializeLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: titleText,
          description: desc,
          url: canonicalUrl,
          // Community votes are real user engagement — surfacing the count as an
          // InteractionCounter signals this is an active, participatory page.
          ...(tally.votesA + tally.votesB > 0
            ? {
                interactionStatistic: {
                  '@type': 'InteractionCounter',
                  interactionType: 'https://schema.org/VoteAction',
                  userInteractionCount: tally.votesA + tally.votesB,
                },
              }
            : {}),
        },
        {
          '@type': 'FAQPage',
          url: canonicalUrl,
          mainEntity: [
            {
              '@type': 'Question',
              name: `Who would win in a fight, ${a.name} or ${b.name}?`,
              acceptedAnswer: { '@type': 'Answer', text: vsAnswer(a, b, tally, verdict) },
            },
          ],
        },
      ],
    }),
    body,
  });
}

/** Plain-text answer for the versus FAQ: our verdict, the numbers, and the vote once there is one
 *  to speak of. Kept factual so the rich result never overstates it. */
function vsAnswer(
  a: BotHero,
  b: BotHero,
  tally: { votesA: number; votesB: number },
  verdict: string | null,
): string {
  const total = tally.votesA + tally.votesB;
  const [ahead, most] = tally.votesA >= tally.votesB ? [a, tally.votesA] : [b, tally.votesB];
  const vote =
    total >= ENOUGH_VOTES
      ? `${Math.round((most / total) * 100)}% of ${total} Mythique votes go to ${ahead.name}.`
      : `It's an open debate: vote on Mythique.`;
  return [verdict, statLead(a, b), vote].filter(Boolean).join(' ');
}

// --- Browsable hub pages (categories + universes) -------------------------
// These target head/mid-tail queries ("strongest characters", "marvel
// villains", "dc characters") that a single character page can't rank for, and
// they funnel crawl equity down into the character graph via dense links.

/** SEO copy for each browsable category hub. Mirrors CATEGORY_LABELS /
 *  CATEGORY_DESCRIPTIONS in src/lib/db/heroes/categories.ts — the RN-free api/
 *  bundle can't import that RN module, so keep the slug set in sync when
 *  categories change. Labels are written as the search phrases we want to win,
 *  not the app's short UI labels. */
export const CATEGORY_SEO: Record<string, { label: string; blurb: string }> = {
  popular: {
    label: 'Most Popular Superheroes & Villains',
    blurb:
      'The most beloved and recognizable characters across all of fiction — Marvel, DC, anime, games and beyond — ranked by fame on Mythique.',
  },
  villain: {
    label: 'Greatest Supervillains of All Time',
    blurb:
      'The forces of darkness across Marvel, DC, anime and beyond — the most iconic supervillains, ranked by fame, with powers and stats.',
  },
  xmen: {
    label: 'X-Men Characters',
    blurb:
      "Every member of Charles Xavier's world — X-Men mutants, allies and villains — with powers, stats and who-would-win matchups.",
  },
  'anti-heroes': {
    label: 'Greatest Anti-Heroes',
    blurb:
      'Characters who walk the line between hero and villain — the most iconic anti-heroes across all fiction, with powers and stats.',
  },
  marvel: {
    label: 'Marvel Characters',
    blurb:
      'Heroes and villains from the Marvel Universe — powers, stats, teams and who-would-win matchups, ranked by fame.',
  },
  dc: {
    label: 'DC Characters',
    blurb:
      'Heroes and villains of the DC Universe — powers, stats, teams and who-would-win matchups, ranked by fame.',
  },
  image: {
    label: 'Image Comics Characters',
    blurb:
      'Creator-owned heroes and villains from Image Comics — Spawn, Invincible and more — with powers, stats and matchups.',
  },
  'dark-horse': {
    label: 'Dark Horse Characters',
    blurb:
      'Heroes and villains from Dark Horse Comics — Hellboy, Sin City and beyond — with powers, stats and matchups.',
  },
  strongest: {
    label: 'Strongest Characters',
    blurb:
      'The most physically powerful characters in fiction, ranked by raw strength — with full power stats and matchups.',
  },
  'most-intelligent': {
    label: 'Most Intelligent Characters',
    blurb:
      'The greatest minds across comics, film and games, ranked by intelligence — with full power stats and matchups.',
  },
  'most-iconic': {
    label: 'Most Iconic Characters',
    blurb:
      'The most recognizable characters across comics and screen, ranked by fame — with powers, stats and matchups.',
  },
  'franchise-icons': {
    label: 'Icons Beyond the Comics',
    blurb:
      'Legendary characters from film, TV, games and anime — icons that transcend the page, with powers, stats and matchups.',
  },
  anime: {
    label: 'Anime & Manga Characters',
    blurb:
      'Heroes and villains from the biggest anime and manga — powers, stats and who-would-win matchups, ranked.',
  },
  'video-games': {
    label: 'Video Game Characters',
    blurb:
      'Legends straight out of video-game history — powers, stats and who-would-win matchups, ranked by fame.',
  },
  horror: {
    label: 'Horror Icons',
    blurb:
      'The slashers and monsters of horror cinema — the most iconic villains of horror, with powers, stats and matchups.',
  },
  magic: {
    label: 'Magic Users & Sorcerers',
    blurb:
      'Sorcerers, mystics and wielders of the arcane across comics, film and games — with powers, stats and who-would-win matchups.',
  },
  aliens: {
    label: 'Alien Characters',
    blurb:
      'Heroes and villains born beyond Earth — Kryptonians, Saiyans, symbiotes and more, with powers, stats and matchups.',
  },
  mythology: {
    label: 'Gods & Mythological Characters',
    blurb:
      'Gods, monsters and legends pulled from myth into comics and film — with powers, stats and who-would-win matchups.',
  },
};

/** Cross-links to the other hub pages so crawlers walk between them and equity
 *  spreads across the hub graph. Optionally excludes the current category. */
function hubNav(excludeSlug?: string): string {
  const items = Object.entries(CATEGORY_SEO)
    .filter(([slug]) => slug !== excludeSlug)
    .map(([slug, m]) => `<li><a href="/category/${slug}">${escapeHtml(m.label)}</a></li>`)
    .join('');
  return items ? `<nav><h2>Browse more</h2><ul>${items}</ul></nav>` : '';
}

/** Ordered, linked character list — the internal-link payload of a hub page. */
function characterOrderedList(heroes: RelatedLite[]): string {
  if (heroes.length === 0) return '';
  return `<ol>${heroes.map((h) => `<li>${heroLink(h)}</li>`).join('')}</ol>`;
}

/** JSON-LD for a hub page: CollectionPage wrapping an ItemList of the linked
 *  characters, plus breadcrumbs. `<` escaped so data text can't close the tag. */
function hubJsonLd(name: string, path: string, description: string, heroes: RelatedLite[]): string {
  const itemListElement = heroes.map((h, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: h.name,
    url: `${SITE_URL}/character/${encodeURIComponent(h.id)}`,
  }));
  return serializeLd({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url: `${SITE_URL}${path}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: heroes.length,
      itemListElement,
    },
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Mythique', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Browse', item: `${SITE_URL}/explore` },
        { '@type': 'ListItem', position: 3, name },
      ],
    },
  });
}

/**
 * Crawlable category hub (e.g. /category/strongest): a keyword-targeted H1 +
 * intro, an ordered list of the top characters (each linked into the graph),
 * cross-links to sibling hubs, and CollectionPage JSON-LD. `slug` must be a key
 * of CATEGORY_SEO — the handler validates before calling.
 */
export function buildCategoryBotPage(slug: string, heroes: RelatedLite[]): string {
  const meta = CATEGORY_SEO[slug];
  const path = `/category/${slug}`;
  const body = [
    `<header><h1>${escapeHtml(meta.label)}</h1><p>${escapeHtml(meta.blurb)}</p></header>`,
    section('Characters', characterOrderedList(heroes)),
    hubNav(slug),
    FOOTER,
  ].join('\n');
  return buildDoc({
    title: `${meta.label} — Powers, Stats & Rankings | Mythique`,
    description: meta.blurb,
    path,
    ogImage: `${SITE_URL}/og.png`,
    ogType: 'website',
    jsonLd: hubJsonLd(meta.label, path, meta.blurb, heroes),
    body,
  });
}

/**
 * Crawlable universe hub (e.g. /universe/marvel): every catalogue character from
 * one publisher/studio, linked into the graph. `name` is the display name (brand
 * name for a registered universe, else the raw publisher); `slug` is the canonical
 * path segment (stable brand slug, else the raw name) — the handler resolves both
 * so /universe/<slug> and /universe/<raw> collapse to one canonical URL.
 */
export function buildUniverseBotPage(name: string, slug: string, heroes: RelatedLite[]): string {
  const label = `${name} Characters`;
  const blurb =
    `Every character from ${name} on Mythique — heroes, villains, powers, stats and ` +
    `who-would-win matchups, ranked by fame.`;
  const path = `/universe/${encodeURIComponent(slug)}`;
  const body = [
    `<header><h1>${escapeHtml(label)}</h1><p>${escapeHtml(blurb)}</p></header>`,
    section('Characters', characterOrderedList(heroes)),
    hubNav(),
    FOOTER,
  ].join('\n');
  return buildDoc({
    title: `${name} Characters — Heroes, Villains & Power Stats | Mythique`,
    description: blurb,
    path,
    ogImage: `${SITE_URL}/og.png`,
    ogType: 'website',
    jsonLd: hubJsonLd(label, path, blurb, heroes),
    body,
  });
}

/**
 * Crawlable franchise hub (e.g. /franchise/Star Wars): every catalogue character
 * whose `franchise` exactly equals `name`, linked into the graph. Franchises have
 * no brand registry, so the canonical is always the URL-encoded raw name — which
 * is exactly how the app's /franchise/[slug] route resolves it.
 */
export function buildFranchiseBotPage(name: string, heroes: RelatedLite[]): string {
  const label = `${name} Characters`;
  const blurb =
    `Every character from the ${name} franchise on Mythique — heroes, villains, ` +
    `powers, stats and who-would-win matchups, ranked by fame.`;
  const path = `/franchise/${encodeURIComponent(name)}`;
  const body = [
    `<header><h1>${escapeHtml(label)}</h1><p>${escapeHtml(blurb)}</p></header>`,
    section('Characters', characterOrderedList(heroes)),
    hubNav(),
    FOOTER,
  ].join('\n');
  return buildDoc({
    title: `${name} Characters — Full List, Powers & Stats | Mythique`,
    description: blurb,
    path,
    ogImage: `${SITE_URL}/og.png`,
    ogType: 'website',
    jsonLd: hubJsonLd(label, path, blurb, heroes),
    body,
  });
}

// --- Family trees ---------------------------------------------------------

export type BotHouse = {
  house: {
    slug: string;
    name: string;
    universe: string | null;
    words: string | null;
    seat: string | null;
    blurb: string | null;
  };
  members: { id: string; name: string; portrait_url?: string | null }[];
  /** `related_hero_id` is `hero_id`'s `role`: Damian, Batman, "son". */
  edges: { hero_id: string; related_hero_id: string | null; role: string | null }[];
};

/**
 * Crawlable family tree: "Skywalker family tree", "who is Damian Wayne's father". The page draws
 * a tree, which a crawler cannot read, so this says it: each of them, and who is what to them.
 */
export function buildHouseBotPage({ house, members, edges }: BotHouse): string {
  const by = new Map(members.map((m) => [m.id, m]));
  const heading = `${house.name} family tree`;
  const some = members.slice(0, 3).map((m) => m.name);
  const desc =
    `The ${house.name} family tree${house.universe ? ` from ${house.universe}` : ''}: ` +
    `${members.length} characters including ${some.slice(0, -1).join(', ')} and ` +
    `${some[some.length - 1]}, and how they are related.`;
  const kin = members
    .map((m) => {
      const said = new Set<string>();
      const theirs = edges.flatMap((e) => {
        const other = e.hero_id === m.id && e.related_hero_id ? by.get(e.related_hero_id) : null;
        if (!other || other.id === m.id || said.has(other.id)) return [];
        said.add(other.id);
        return [`${heroLink(other)}${e.role ? ` (${escapeHtml(e.role)})` : ''}`];
      });
      return theirs.length > 0
        ? `<tr><th scope="row">${heroLink(m)}</th><td>${theirs.join(', ')}</td></tr>`
        : '';
    })
    .join('');
  const path = `/house/${encodeURIComponent(house.slug)}`;
  const body = [
    `<header><h1>${escapeHtml(heading)}</h1></header>`,
    house.blurb ? `<p>${escapeHtml(house.blurb)}</p>` : '',
    section(
      'About',
      `<table>${factRow('Universe', house.universe)}${factRow('Seat', house.seat)}${factRow(
        'Words',
        house.words,
      )}</table>`,
    ),
    section('Who is related to whom', kin ? `<table>${kin}</table>` : ''),
    section('Everybody in it', relationList(members)),
    `<p><a href="/house">More family trees</a></p>`,
    FOOTER,
  ].join('\n');
  return buildDoc({
    title: `${house.name} Family Tree — Who Is Related to Whom | Mythique`,
    description: desc,
    path,
    ogImage: members.find((m) => m.portrait_url)?.portrait_url ?? `${SITE_URL}/og.png`,
    ogType: 'website',
    jsonLd: hubJsonLd(heading, path, desc, members),
    body,
  });
}

/** Unknown-id response — noindex so crawlers drop dead URLs instead of
 *  indexing an empty shell. Served with a 404 status by the handler. */
export function buildNotFoundPage(): string {
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<title>Page not found — Mythique</title>
<meta name="robots" content="noindex">
</head><body><p>Page not found. <a href="${SITE_URL}/explore">Explore Mythique</a></p></body></html>`;
}

// ── events ──────────────────────────────────────────────────────────────────
//
// The archive is the reason these exist. A hub URL means "D23", and what it
// means changes every August; an EDITION URL means "D23 2026" and never changes,
// which is the only kind of page that can hold a ranking for a year-qualified
// query. "what happened at d23 2026" is a real query with real intent, and until
// event_editions existed there was nothing durable to point at it.
//
// Schema.org `Event` rather than CollectionPage: this genuinely is an event with
// a start and end date, and saying so is both true and the thing that can earn a
// rich result. The edition page uses `eventStatus: EventScheduled` with dates in
// the past, which is how a concluded event is correctly described.

export interface BotEventEdition {
  edition_slug: string;
  live_from: string | null;
  live_to: string | null;
  spike_ratio?: number | string | null;
}

export interface BotEventAnnouncement {
  title: string;
  title_id: string | null;
  title_name: string | null;
  channel: string;
  published_at: string | null;
}

/** The series hub: what this event is, and every edition on record. */
export function buildEventHubBotPage(
  slug: string,
  headline: string,
  editions: BotEventEdition[],
): string {
  const path = `/event/${encodeURIComponent(slug)}`;
  const years = editions.map((e) => e.edition_slug).join(', ');
  const blurb =
    `${headline} on Mythique — every edition on record` +
    (years ? ` (${years})` : '') +
    `, with the trailers, announcements and characters each one moved.`;
  const list = editions.length
    ? `<ol>${editions
        .map(
          (e) =>
            `<li><a href="${path}/${encodeURIComponent(e.edition_slug)}">` +
            `${escapeHtml(headline)} ${escapeHtml(e.edition_slug)}</a>` +
            (e.live_from ? ` — ${escapeHtml(e.live_from)}` : '') +
            `</li>`,
        )
        .join('')}</ol>`
    : '';
  const body = [
    `<header><h1>${escapeHtml(headline)}</h1><p>${escapeHtml(blurb)}</p></header>`,
    section('Editions', list),
    `<nav><h2>Browse more</h2><ul><li><a href="/event">All events</a></li></ul></nav>`,
    FOOTER,
  ].join('\n');
  return buildDoc({
    title: `${headline} — Every Edition, Trailers & Announcements | Mythique`,
    description: blurb,
    path,
    ogImage: `${SITE_URL}/og.png`,
    ogType: 'website',
    jsonLd: serializeLd({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: headline,
      description: blurb,
      url: `${SITE_URL}${path}`,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: editions.length,
        itemListElement: editions.map((e, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: `${headline} ${e.edition_slug}`,
          url: `${SITE_URL}${path}/${encodeURIComponent(e.edition_slug)}`,
        })),
      },
    }),
    body,
  });
}

/** One frozen edition — the page built to answer "what happened at X in YEAR". */
export function buildEventEditionBotPage(
  slug: string,
  edition: string,
  headline: string,
  liveFrom: string | null,
  liveTo: string | null,
  announcements: BotEventAnnouncement[],
  trailers: BotTitle[],
  movers: RelatedLite[],
): string {
  const path = `/event/${encodeURIComponent(slug)}/${encodeURIComponent(edition)}`;
  const name = `${headline} ${edition}`;
  const when = liveFrom
    ? liveTo && liveTo !== liveFrom
      ? `${liveFrom} to ${liveTo}`
      : liveFrom
    : '';
  const blurb =
    `Everything announced at ${name}${when ? ` (${when})` : ''} — trailers, reveals and the ` +
    `characters whose readership moved, measured as it happened.`;

  // The announcements ARE the page. Everything else on an event page is derived
  // from attention; this is the only part that says what was said.
  const annList = announcements.length
    ? `<ul>${announcements
        .map((a) => {
          const label = escapeHtml(a.title);
          const linked = a.title_id
            ? `<a href="/title/${encodeURIComponent(a.title_id)}">${label}</a>`
            : label;
          return `<li>${linked} — ${escapeHtml(a.channel)}</li>`;
        })
        .join('')}</ul>`
    : '';
  const trailerList = trailers.length
    ? `<ul>${trailers
        .map(
          (t) => `<li><a href="/title/${encodeURIComponent(t.id)}">${escapeHtml(t.title)}</a></li>`,
        )
        .join('')}</ul>`
    : '';

  const body = [
    `<header><h1>${escapeHtml(name)}</h1><p>${escapeHtml(blurb)}</p></header>`,
    section('What was announced', annList),
    section('Trailers', trailerList),
    section('Characters it moved', characterOrderedList(movers)),
    `<nav><h2>Browse more</h2><ul>` +
      `<li><a href="/event/${encodeURIComponent(slug)}">All ${escapeHtml(headline)} editions</a></li>` +
      `<li><a href="/event">All events</a></li></ul></nav>`,
    FOOTER,
  ].join('\n');

  return buildDoc({
    title: `${name} — Everything Announced, Trailers & Reveals | Mythique`,
    description: blurb,
    path,
    ogImage: `${SITE_URL}/og.png`,
    ogType: 'article',
    jsonLd: serializeLd({
      '@context': 'https://schema.org',
      '@type': 'Event',
      name,
      description: blurb,
      url: `${SITE_URL}${path}`,
      ...(liveFrom ? { startDate: liveFrom } : {}),
      ...(liveTo ? { endDate: liveTo } : {}),
      // Concluded, not cancelled or postponed: dates in the past plus
      // EventScheduled is how schema.org describes an event that happened.
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      organizer: { '@type': 'Organization', name: headline },
    }),
    body,
  });
}
