/**
 * Whether a character's page is worth a search engine's time.
 *
 * Most of the catalogue is somebody in one panel of one comic: a name, a line, and nothing the
 * page can add. Listing those asks Google to judge the site on them, and to spend its few visits
 * there. So a page is listed when it is about somebody people know (a painting, power stats, some
 * fame, twenty comics) or when it has enough to read. The rest keep their pages, and their links.
 */
function worthFinding(hero) {
  return Boolean(
    hero.portrait_url ||
    typeof hero.strength === 'number' ||
    (hero.fame_score ?? 0) >= 5 ||
    (hero.issue_count ?? 0) >= 20 ||
    ((hero.summary ?? '').trim().length >= 80 && hero.has_description),
  );
}

module.exports = { worthFinding };
