import { render, screen } from '@testing-library/react-native';
import { HeroAvatar } from '../../../src/components/HeroAvatar';
import { HeroImage } from '../../../src/components/HeroImage';
import { UNKNOWN } from '../../../src/constants/unknown';

const drawn = () => JSON.stringify(screen.toJSON());
const BLANK =
  'https://comicvine.gamespot.com/a/uploads/scale_large/11122/111222211/6373148-blank.png';

describe('somebody there is no picture of', () => {
  it.each([null, BLANK])('is behind a mask and not two letters (%s)', (imageUrl) => {
    const onLoad = jest.fn();
    render(<HeroImage id="cv-1" name="Ushiano" imageUrl={imageUrl} onLoad={onLoad} />);
    expect(drawn()).toContain(UNKNOWN.mask);
    expect(screen.queryByText(/^[A-Z?]{1,2}$/)).toBeNull();
    // Whoever is waiting for a picture is not left waiting.
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it('is only a head among the icons, with no box round it', () => {
    render(<HeroAvatar id="cv-1" name="Ushiano" size={44} bare />);
    expect(drawn()).toContain(UNKNOWN.mask);
    expect(drawn()).not.toContain(UNKNOWN.body);
  });

  it('is nowhere when there is a picture', () => {
    render(<HeroImage id="cv-1" name="Storm" imageUrl="https://pictures.example/storm.jpg" />);
    expect(drawn()).not.toContain(UNKNOWN.mask);
  });
});
