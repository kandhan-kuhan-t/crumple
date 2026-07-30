import { describe, expect, it } from 'vitest';
import {
  ANIMATION_FAMILIES,
  NOTE_TREATMENTS,
  noteAnimationTreatment,
  noteTreatmentSupportsTransparent,
} from './noteTreatments';

describe('sticky-note animation treatments', () => {
  it('resolves every visual treatment to a complete material family', () => {
    for (const treatment of NOTE_TREATMENTS) {
      expect(noteAnimationTreatment(treatment.id)).toMatchObject({
        id: treatment.id,
        label: treatment.label,
        family: expect.any(String),
        stiffness: expect.any(Number),
        crumple: expect.any(Number),
        fold: expect.any(Number),
        roughness: expect.any(Number),
        opacity: expect.any(Number),
        emberCount: expect.any(Number),
        burnSteps: expect.any(Number),
      });
    }
  });

  it('uses materially distinct profiles and falls back to classic paper', () => {
    expect(noteAnimationTreatment('liquid-glass')).toMatchObject(ANIMATION_FAMILIES.glass);
    expect(noteAnimationTreatment('felt-patch')).toMatchObject(ANIMATION_FAMILIES.soft);
    expect(noteAnimationTreatment('sea-stone')).toMatchObject(ANIMATION_FAMILIES.rigid);
    expect(noteAnimationTreatment('unknown')).toMatchObject({
      id: 'classic',
      ...ANIMATION_FAMILIES.paper,
    });
  });

  it('keeps family identity while every note color changes the physical surface', () => {
    expect(noteAnimationTreatment('candy-gummy', 'sun').surface).toBe('#ff7cbd');
    expect(noteAnimationTreatment('candy-gummy', 'sky').surface).toBe('#83cef5');
    expect(noteAnimationTreatment('candy-gummy', 'sun').surface)
      .not.toBe(noteAnimationTreatment('candy-gummy', 'sky').surface);
  });

  it('provides Bubblegum a surface color for yellow notes', () => {
    expect(noteAnimationTreatment('bubblegum', 'sun')).toMatchObject({
      surface: '#ffec99',
      surfaceOverride: true,
    });
  });

  it('provides Classic a surface color for yellow notes', () => {
    expect(noteAnimationTreatment('classic', 'sun')).toMatchObject({
      surface: '#ffec99',
      surfaceOverride: true,
    });
  });

  it('only enables transparent surfaces for glass and translucent materials', () => {
    expect(noteTreatmentSupportsTransparent('clear-glass')).toBe(true);
    expect(noteTreatmentSupportsTransparent('transparent-film')).toBe(true);
    expect(noteTreatmentSupportsTransparent('bubblegum')).toBe(false);
    expect(noteAnimationTreatment('clear-glass', 'transparent')).toMatchObject({
      surface: '#ffffff00',
      surfaceOverride: true,
    });
  });

  it('keeps a treatment-specific current surface as its default color', () => {
    expect(noteAnimationTreatment('crt-terminal', 'sun')).toMatchObject({
      family: 'rigid',
      surface: '#15202acf',
    });
    expect(noteAnimationTreatment('crt-terminal', 'blush').surface).toBe('#3b1f2acf');
    expect(noteAnimationTreatment('crt-terminal', 'sky').surface).toBe('#172d3bcf');
  });
});
