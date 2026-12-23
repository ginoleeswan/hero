import {
  bloomed,
  drawnOf,
  framesOf,
  passing,
  poseAt,
  type Key,
} from '../../../src/lib/landing/scroll';

describe('what is where at some point of the scroll', () => {
  const keys: Key[] = [
    [1, { x: 10, o: 0 }],
    [2, { x: 20, o: 1 }, 'linear'],
    [3, { y: 5 }],
  ];

  it('stays as it was before the first and after the last', () => {
    expect(poseAt(keys, 0)).toMatchObject({ x: 10, o: 0, s: 1 });
    expect(poseAt(keys, 9)).toMatchObject({ x: 20, y: 5, o: 1 });
  });

  it('keeps what a key does not mention', () => {
    expect(poseAt(keys, 3)).toMatchObject({ x: 20, y: 5, o: 1 });
  });

  it('gives the browser every key as a share of the whole of it', () => {
    const { move } = framesOf(keys, 4);
    expect(move[0].offset).toBe(0);
    expect(move[move.length - 1].offset).toBe(1);
    expect(move.map((f) => f.offset)).toEqual(expect.arrayContaining([0.25, 0.5, 0.75]));
  });

  it('is the same once it has been written down and read back', () => {
    // An ease nobody gave comes back as null, which a browser refuses.
    const back = framesOf(JSON.parse(JSON.stringify(keys)) as Key[], 4);
    expect(back).toEqual(framesOf(keys, 4));
    for (const { easing } of back.move) expect(easing).not.toBeNull();
  });

  it('is not there to be tapped when it cannot be seen', () => {
    expect(framesOf(passing(1, 2), 4).seen).not.toBeNull();
    expect(framesOf([[0, { x: 1 }]], 4).seen).toBeNull();
  });
});

it('opens out from one point until there is all of it', () => {
  const frames = bloomed([10, 20], 300, [1, 2], 4);
  expect(frames.map((f) => f.offset)).toEqual([0, 0.25, 0.5, 1]);
  expect(frames[0].clipPath).toBe('circle(0px at 10px 20px)');
  expect(frames[3].clipPath).toBe('circle(300px at 10px 20px)');
});

it('draws a line from one end to the other, and leaves it there', () => {
  expect(drawnOf([1, 2], 4)).toEqual([
    { offset: 0, strokeDashoffset: 1 },
    { offset: 0.25, strokeDashoffset: 1 },
    { offset: 0.5, strokeDashoffset: 0 },
    { offset: 1, strokeDashoffset: 0 },
  ]);
});
