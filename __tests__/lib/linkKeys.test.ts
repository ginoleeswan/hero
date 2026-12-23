/** @jest-environment jsdom */
import { installLinkKeys } from '../../src/lib/linkKeys';

const press = (el: Element, more: KeyboardEventInit = {}) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, ...more }));

describe('Enter on a link', () => {
  const opened = jest.fn();
  const make = (tag: string, role?: string) => {
    const el = document.createElement(tag);
    if (role) el.setAttribute('role', role);
    el.addEventListener('click', opened);
    // As a Pressable does with it.
    el.addEventListener('keydown', (e) => e.stopPropagation());
    document.body.append(el);
    return el;
  };
  let remove: () => void;
  beforeEach(() => {
    opened.mockClear();
    remove = installLinkKeys();
  });
  afterEach(() => remove());

  it('opens it, once, however long it is held', () => {
    const link = make('div', 'link');
    press(link);
    press(link, { repeat: true });
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it('leaves alone what the browser or the button sees to', () => {
    press(make('a', 'link'));
    press(make('div', 'button'));
    press(make('div'));
    press(make('div', 'link'), { key: ' ' });
    press(make('div', 'link'), { metaKey: true });
    expect(opened).not.toHaveBeenCalled();
  });

  it('stops when it is taken away', () => {
    remove();
    press(make('div', 'link'));
    expect(opened).not.toHaveBeenCalled();
  });
});
