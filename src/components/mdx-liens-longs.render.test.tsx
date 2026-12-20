// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Une adresse écrite en clair dans une fiche (lien automatique GFM) est un mot
 * sans coupure : à 320 px, l'adresse d'un PDF de 90 caractères poussait la
 * page du dossier réchauffement à 646 px de large (mesuré le 07/12/2026 par un
 * chargement direct). Le lien MDX doit pouvoir se couper.
 */
import { render, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { baseMdxComponents } from './mdx-components';

afterEach(() => cleanup());

describe('liens du corps des fiches', () => {
  it('une adresse longue peut se couper (overflow-wrap: break-word)', () => {
    const A = baseMdxComponents.a;
    const url = 'https://environnement.brussels/sites/default/files/user_files/resume_non_technique_pge_fr.pdf';
    const { getByRole } = render(<A href={url}>{url}</A>);
    expect(getByRole('link').className.split(/\s+/)).toContain('wrap-break-word');
  });
});
