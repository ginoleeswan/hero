// "Somebody is really there" (web only). The first time a hand touches the page
// (a tap, a key, a wheel or a finger dragging) one row goes into
// `visitor_signals` with this browser's random id and nothing else: not what was
// touched, not where. It is what lets the command center tell a person who read
// one page from a crawler that loaded one.
//
// `scroll` is deliberately not on the list: pages and scripts scroll themselves.
// `isTrusted` is false for events a script made up.
import { supabase } from './supabase';
import { getSessionId } from './db/pageViews';
import { isSomebody } from './visitorContext';

const SENT_KEY = 'mythique_touched';
const SIGNS = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;

async function send(): Promise<void> {
  try {
    const sid = getSessionId();
    if (!sid) return;
    // No upsert: that needs a read policy, and this table is insert-only. A
    // second row for the same browser is a 23505, which means it is recorded.
    const { error } = await supabase.from('visitor_signals').insert({ session_id: sid });
    // Anything else (the table is not there yet, no network) tries again on a
    // later page load.
    if (!error || error.code === '23505') localStorage.setItem(SENT_KEY, '1');
  } catch {
    // fire-and-forget, like every analytics write
  }
}

/** Start listening. Returns a function that stops. No-op once recorded. */
export function watchForPerson(): () => void {
  const nothing = () => {};
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return nothing;
  try {
    if (localStorage.getItem(SENT_KEY)) return nothing;
  } catch {
    return nothing; // storage disabled: there is no id to record either
  }
  const stop = () => SIGNS.forEach((s) => window.removeEventListener(s, onSign, true));
  function onSign(e: Event) {
    if (!e.isTrusted) return;
    stop();
    if (isSomebody()) void send();
  }
  SIGNS.forEach((s) => window.addEventListener(s, onSign, { capture: true, passive: true }));
  return stop;
}
