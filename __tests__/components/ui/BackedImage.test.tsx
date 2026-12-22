import { render, fireEvent, screen } from '@testing-library/react-native';
import { Image } from '../../../src/components/ui/BackedImage';

jest.mock('expo-image', () => {
  const { View } = jest.requireActual('react-native');
  return { Image: View };
});

const FIGURE =
  'https://res.cloudinary.com/dgrsb5o4p/image/upload/f_webp,w_480/game-figures/hero/69';
const OTHER = FIGURE.replace(/69$/, '638');
const COMICVINE = 'https://comicvine.gamespot.com/a/uploads/scale_large/1/2.jpg';

const shown = () => screen.getByTestId('picture');
const address = () => (shown().props.source as { uri: string }).uri;

describe('BackedImage', () => {
  it('goes to our copy when Cloudinary fails, and says nothing', async () => {
    const onError = jest.fn();
    await render(<Image testID="picture" source={{ uri: FIGURE }} onError={onError} />);
    expect(address()).toBe(FIGURE);
    await fireEvent(shown(), 'error', { error: '401' });
    expect(address()).toBe('https://mythique.app/backup/figure/69.avif');
    expect(onError).not.toHaveBeenCalled();
  });

  it('says so when the copy fails too', async () => {
    const onError = jest.fn();
    await render(<Image testID="picture" source={{ uri: FIGURE }} onError={onError} />);
    await fireEvent(shown(), 'error', { error: '401' });
    await fireEvent(shown(), 'error', { error: '404' });
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('gives the next picture its own chance on a recycled card', async () => {
    const view = await render(<Image testID="picture" source={{ uri: FIGURE }} />);
    await fireEvent(shown(), 'error', { error: '401' });
    await view.rerender(<Image testID="picture" source={{ uri: OTHER }} />);
    expect(address()).toBe(OTHER);
  });

  it('leaves pictures from anywhere else alone', async () => {
    const onError = jest.fn();
    await render(<Image testID="picture" source={{ uri: COMICVINE }} onError={onError} />);
    await fireEvent(shown(), 'error', { error: '404' });
    expect(address()).toBe(COMICVINE);
    expect(onError).toHaveBeenCalledTimes(1);
  });
});
