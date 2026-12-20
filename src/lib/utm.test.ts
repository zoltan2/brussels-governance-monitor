import { describe, it, expect } from 'vitest';
import { avecUtm } from './utm';

const U = { source: 'bgm-email', campagne: 'confirmation', contenu: 'bouton' };

describe('avecUtm', () => {
  it('marque un lien du site en gardant le jeton et le fragment', () => {
    const r = new URL(avecUtm('https://governance.brussels/fr/subscribe/confirm?token=abc#haut', U));
    expect(r.searchParams.get('token')).toBe('abc');
    expect(r.searchParams.get('utm_source')).toBe('bgm-email');
    expect(r.searchParams.get('utm_medium')).toBe('email');
    expect(r.searchParams.get('utm_campaign')).toBe('confirmation');
    expect(r.searchParams.get('utm_content')).toBe('bouton');
    expect(r.hash).toBe('#haut');
  });

  it('marque les sous-domaines BGM (magazine, stuut) et www', () => {
    expect(avecUtm('https://magazine.governance.brussels/s50/', U)).toContain('utm_source=bgm-email');
    expect(avecUtm('https://www.governance.brussels/nl', U)).toContain('utm_source=bgm-email');
  });

  it('laisse les autres sites, les mailto et les liens déjà marqués', () => {
    expect(avecUtm('https://www.linkedin.com/in/x', U)).toBe('https://www.linkedin.com/in/x');
    expect(avecUtm('https://evil-governance.brussels.example/x', U)).toBe('https://evil-governance.brussels.example/x');
    expect(avecUtm('mailto:a@b.be', U)).toBe('mailto:a@b.be');
    const deja = 'https://governance.brussels/fr?utm_source=bgm-digest&utm_campaign=weekly';
    expect(avecUtm(deja, U)).toBe(deja);
    expect(avecUtm('pas une url', U)).toBe('pas une url');
  });
});
