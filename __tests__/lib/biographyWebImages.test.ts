import { lazyBiographyImages } from '../../src/lib/biographyWebImages';

// Shape of a real ComicVine embed, after useBiography's cleanup.
const embed = (align: string, ratio = '143.2') =>
  `<figure data-align="${align}" data-embed-type="image" style="width: 747px">` +
  `<a class="fluid-height" style="padding-bottom:${ratio}%" href="x.jpg">` +
  `<img alt="Hulk" src="small.jpg" srcset="original.jpg 747w, small.jpg 427w"></a></figure>`;

describe('lazyBiographyImages', () => {
  it('makes every image lazy, embedded or loose', () => {
    const out = lazyBiographyImages(`${embed('right')}<p><img src="loose.jpg"></p>`);
    expect(out.match(/<img loading="lazy" decoding="async"/g)).toHaveLength(2);
  });

  it('tells the browser how wide each image is drawn, so it need not fetch the original', () => {
    expect(lazyBiographyImages(embed('right'))).toContain('100vw, 342px');
    expect(lazyBiographyImages(embed('left'))).toContain('100vw, 342px');
    expect(lazyBiographyImages(embed('center'))).toContain('100vw, 812px');
  });

  it("reserves each image's shape so text does not move as it loads", () => {
    expect(lazyBiographyImages(embed('right', '66.4'))).toContain('aspect-ratio:auto 100 / 66.4');
  });

  it('keeps the source, the srcset and the surrounding text', () => {
    const out = lazyBiographyImages(`<p>Before</p>${embed('right')}<p>After</p>`);
    expect(out).toContain('src="small.jpg" srcset="original.jpg 747w, small.jpg 427w"');
    expect(out.startsWith('<p>Before</p><figure')).toBe(true);
    expect(out.endsWith('</figure><p>After</p>')).toBe(true);
  });
});
