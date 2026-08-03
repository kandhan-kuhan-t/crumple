import { describe, expect, it } from 'vitest';
import { archivedCrumpleParams, archivedCrumpleSeed } from './archivedCrumpleParams';

describe('archivedCrumpleParams', () => {
  it('derives a stable shader seed from the note id', () => {
    expect(archivedCrumpleSeed('archived-a')).toBe(archivedCrumpleSeed('archived-a'));
    expect(archivedCrumpleSeed('archived-a')).not.toBe(archivedCrumpleSeed('archived-b'));
  });

  it('maps note surface colors into paper shader tones', () => {
    const params = archivedCrumpleParams('archived-a', '#ffec99');
    expect(params.colorBack).toBe('#ffec99');
    expect(params.colorFront).toBe('#ffec99');
    expect(params.crumples).toBeGreaterThan(0.5);
    expect(params.foldCount).toBeGreaterThan(8);
  });

  it.each(['#ffec99', '#ffc6c0', '#bce5fa', '#c8ebcd', '#dbcafa'])(
    'preserves the source surface %s without a color shift',
    (surface) => {
      const params = archivedCrumpleParams('archived-a', surface);
      expect(params.colorBack).toBe(surface);
      expect(params.colorFront).toBe(surface);
    },
  );
});
