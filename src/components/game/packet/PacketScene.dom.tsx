'use dom';

// The packet, as a component. On web this is an ordinary element; on iOS and
// Android Expo runs it in a transparent webview laid under the native text and
// controls. Either way it fills its parent, and draws nothing but the packet and
// the stickers.
import { useEffect, useRef, useState } from 'react';
import type { DOMProps } from 'expo/dom';
import { CLUE_TEXTURE, PRIZE_TEXTURE, type Box } from '../../../lib/game/packetLayout';
import type { Finish } from '../../../lib/game/packetRules';
import type { ClueKind } from '../../../lib/game/packets';
import { cropPainting, drawBacking, drawPrint, loadImage, toCanvas } from './art';
import { createPacket, type PacketEngine } from './engine';
import { playSound } from './sound';

export interface PacketSceneProps {
  /** Changes when a different day's packet is opened. */
  date: string;
  painting: string;
  face: [number, number, number, number];
  trim?: [number, number, number, number];
  stickers: { id: ClueKind; url: string }[];
  /** The hero's own sticker, for the end. */
  prize: string;
  finish: Finish;
  /** Stickers gone, in the order they went. */
  off: ClueKind[];
  /** Whether stickers can be taken off right now. */
  live: boolean;
  /** The game is over: tear it open. */
  open: boolean;
  /** This packet was already finished when the page opened: skip to the sticker. */
  finished: boolean;
  sound: boolean;
  width: number;
  height: number;
  packetBox: Box;
  slots: Box[];
  prizeBox: Box;
  /** The packet is on screen, before its stickers go on. */
  onShown: () => Promise<void>;
  onReady: () => Promise<void>;
  onPeel: (id: ClueKind) => Promise<void>;
  /** The foil is off and the sticker is on its way. */
  onOpened: () => Promise<void>;
  /** No WebGL, or an image would not load. */
  onFail: () => Promise<void>;
  dom?: DOMProps;
}

const FILL = { position: 'absolute', inset: 0, width: '100%', height: '100%' } as const;
const CANVAS = { ...FILL, display: 'block', touchAction: 'none' } as const;

export default function PacketScene(props: PacketSceneProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<PacketEngine | null>(null);
  const [ready, setReady] = useState(false);
  // The engine outlives any one render, so it reads the current props through
  // here rather than being torn down and rebuilt when a callback changes.
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  const { date, off, live, open, finished, width, height, packetBox, slots, prizeBox } = props;

  useEffect(() => {
    let alive = true;
    const node = canvas.current;
    if (!node) return;
    const start = latest.current;
    // On native the webview's own page is opaque white until told otherwise.
    document.documentElement.style.background = 'transparent';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const load = async () => {
      const [painting, ...art] = await Promise.all(
        [start.painting, ...start.stickers.map((s) => s.url)].map(loadImage),
      );
      if (!alive) return;
      const card = cropPainting(painting, start.face, start.trim);
      const made = createPacket({
        canvas: node,
        painting: card.canvas,
        print: drawPrint(),
        backing: drawBacking(),
        face: card.face,
        stickers: start.stickers.map((s, i) => ({ id: s.id, art: toCanvas(art[i], CLUE_TEXTURE) })),
        reduced,
        sound: (kind, volume) => {
          if (latest.current.sound) playSound(kind, volume);
        },
        onPeel: (id) => void latest.current.onPeel(id),
      });
      engine.current = made;
      const now = latest.current;
      made.resize(now.width, now.height, now.packetBox, now.slots, now.prizeBox);
      made.restore(now.off);
      void now.onShown();
      if (!now.finished) await made.intro();
      if (!alive) return;
      setReady(true);
      void latest.current.onReady();
    };
    load().catch(() => {
      if (alive) void latest.current.onFail();
    });
    return () => {
      alive = false;
      engine.current?.dispose();
      engine.current = null;
      setReady(false);
    };
  }, [date]);

  useEffect(() => {
    engine.current?.resize(width, height, packetBox, slots, prizeBox);
  }, [width, height, packetBox, slots, prizeBox]);

  useEffect(() => {
    if (ready) engine.current?.setLive(live);
  }, [ready, live]);

  useEffect(() => {
    if (!ready) return;
    for (const id of off) void engine.current?.peel(id);
  }, [ready, off]);

  useEffect(() => {
    const made = engine.current;
    if (!ready || !open || !made) return;
    let alive = true;
    const run = async () => {
      const { prize, finish } = latest.current;
      const art = loadImage(prize);
      if (!finished) await made.burst();
      if (!alive) return;
      void latest.current.onOpened();
      const sticker = toCanvas(await art, PRIZE_TEXTURE);
      if (alive) await made.award(sticker, finish, finished);
    };
    run().catch(() => {
      if (alive) void latest.current.onOpened();
    });
    return () => {
      alive = false;
    };
  }, [ready, open, finished]);

  // A sheen now and then, so a packet left alone still looks like foil.
  useEffect(() => {
    if (!ready || open) return;
    const id = setInterval(() => {
      if (!document.hidden) engine.current?.glint();
    }, 5200);
    return () => clearInterval(id);
  }, [ready, open]);

  return (
    <div style={FILL}>
      <canvas ref={canvas} style={CANVAS} aria-hidden />
    </div>
  );
}
