// Places in the command center's frame that the open page fills in.
//
// Each lane knows its own pages, their live counts and its page-wide controls,
// but on a desktop those belong in the frame: pages in the sidebar, title and
// controls in the header. The shell publishes the three elements here and
// `SubTabs` draws into them, so no lane has to hand its state up.
import { createContext, useContext } from 'react';

export interface ShellSlots {
  /** The sidebar is showing, so `SubTabs` must not draw its own strip. */
  sidebar: boolean;
  /** Under the current lane in the sidebar. Null for the first render. */
  pages: HTMLElement | null;
  /** The header's title. */
  title: HTMLElement | null;
  /** The header's right side, before the status and refresh. */
  controls: HTMLElement | null;
}

const NONE: ShellSlots = { sidebar: false, pages: null, title: null, controls: null };

export const ShellSlotsContext = createContext<ShellSlots>(NONE);
export const useShellSlots = () => useContext(ShellSlotsContext);
