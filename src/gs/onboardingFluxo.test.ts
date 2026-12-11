import { describe, expect, it } from 'vitest';
import { onboardingTermina } from './Onboarding';

describe('boas-vindas', () => {
  it('pular a renda não encerra o começo', () => {
    expect(onboardingTermina(false, true)).toBe(false);
    expect(onboardingTermina(false, false)).toBe(false);
  });
  it('só termina quando a pessoa conclui de verdade, sem pular a renda', () => {
    expect(onboardingTermina(true, false)).toBe(true);
    expect(onboardingTermina(true, true)).toBe(false);
  });
});
