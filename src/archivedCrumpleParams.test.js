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
    expect(params.colorFront).toBe('#c2af5c');
    expect(params.crumples).toBeGreaterThan(0.5);
    expect(params.foldCount).toBeGreaterThan(8);
  });
});
