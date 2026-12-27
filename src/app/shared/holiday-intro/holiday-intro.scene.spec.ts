import { ROND, mesurerDecor, ouverture } from './holiday-intro.scene';

describe('la scène des fêtes', () => {
  it('au repos, rien n’est percé et le rond est en bas', () => {
    expect(ouverture(0, 1000, 800)).toEqual({
      x: 500,
      y: 800 - ROND.bas,
      rayon: 0,
      anneau: ROND.rayon,
    });
  });

  it('à la fin, l’ouverture couvre tout l’écran depuis le centre', () => {
    const fin = ouverture(1, 1000, 800);
    expect(fin.y).toBe(400);
    expect(fin.rayon).toBeGreaterThanOrEqual(Math.hypot(500, 400));
  });

  it('pose le logo sur la neige, sur téléphone comme sur ordinateur', () => {
    for (const [w, h] of [
      [390, 844],
      [1280, 800],
    ]) {
      const { logoBase, logoSize } = mesurerDecor(w, h);
      expect(logoBase).toBeGreaterThanOrEqual(0.7);
      expect(logoBase).toBeLessThanOrEqual(0.86);
      expect(logoSize).toBeGreaterThan(0.2);
    }
  });
});
