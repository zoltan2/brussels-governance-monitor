// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { track } from '@/lib/analytics';
import { LocaleSwitcher } from './locale-switcher';
import { NavLink } from './nav-link';
import { Search } from '@/components/search';

export function Header() {
  const t = useTranslations('nav');
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileExplore, setMobileExplore] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Mobile menu: Escape to close + focus trap + focus management
  useEffect(() => {
    if (!menuOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        mobileToggleRef.current?.focus();
        return;
      }
      // Focus trap: Tab cycles within the mobile menu
      if (e.key === 'Tab' && mobileMenuRef.current) {
        // Le bouton qui ferme le menu (hors du conteneur) fait partie du cycle :
        // sans lui, il restait visible mais inatteignable au clavier (WCAG 2.1.2).
        const focusable = [
          ...(mobileToggleRef.current ? [mobileToggleRef.current] : []),
          ...Array.from(
            mobileMenuRef.current.querySelectorAll<HTMLElement>(
              'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
            )
          ),
        ];
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    // Move focus into mobile menu on open
    const firstLink = mobileMenuRef.current?.querySelector<HTMLElement>('a, button');
    firstLink?.focus();

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  function getMenuItems() {
    return menuRef.current
      ? Array.from(menuRef.current.querySelectorAll<HTMLElement>('[role="menuitem"]'))
      : [];
  }

  function handleMenuKeyDown(e: React.KeyboardEvent) {
    const items = getMenuItems();
    if (items.length === 0) return;
    const current = items.indexOf(document.activeElement as HTMLElement);

    switch (e.key) {
      case 'ArrowDown': {
        e.preventDefault();
        const next = current < items.length - 1 ? current + 1 : 0;
        items[next].focus();
        break;
      }
      case 'ArrowUp': {
        e.preventDefault();
        const prev = current > 0 ? current - 1 : items.length - 1;
        items[prev].focus();
        break;
      }
      case 'Home':
        e.preventDefault();
        items[0].focus();
        break;
      case 'End':
        e.preventDefault();
        items[items.length - 1].focus();
        break;
      case 'Escape':
        e.preventDefault();
        setDropdownOpen(false);
        triggerRef.current?.focus();
        break;
    }
  }

  function handleTriggerKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setDropdownOpen(true);
      setTimeout(() => getMenuItems()[0]?.focus(), 0);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-neutral-50/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <NavLink zone="entete" href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight text-brand-900 min-[375px]:text-base">
          <Image src="/logo.png" alt="" width={28} height={28} className="shrink-0" />
          Brussels Governance Monitor
        </NavLink>

        {/* Bascule à lg (1024 px) et non md (768 px) : mesurée, cette barre réclame
            797 px alors que md n'en offre que 768. À 768 le logo passait sur trois
            lignes, « Domaines » le percutait et « Français » sortait de l'écran.
            À 1024 px il reste 99 px de marge. */}
        <nav aria-label={t('mainNavLabel')} className="hidden items-center gap-4 lg:flex">
          <NavLink zone="entete" href="/domains" className="inline-flex h-5 items-center text-sm text-neutral-600 hover:text-neutral-900">
            {t('domains')}
          </NavLink>
          <NavLink zone="entete" href="/dashboard" className="inline-flex h-5 items-center text-sm text-neutral-600 hover:text-neutral-900">
            {t('dashboard')}
          </NavLink>

          {/* Explorer dropdown */}
          <div ref={dropdownRef} className="relative">
            <button
              ref={triggerRef}
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              onKeyDown={handleTriggerKeyDown}
              className="inline-flex h-5 items-center gap-1 text-sm text-neutral-600 hover:text-neutral-900"
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
            >
              {t('explore')}
              <svg
                className={`h-3.5 w-3.5 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {dropdownOpen && (
              <div ref={menuRef} role="menu" onKeyDown={handleMenuKeyDown} className="absolute left-0 top-full z-50 mt-2 w-56 rounded-lg border border-neutral-200 bg-neutral-50 py-2 shadow-lg">
                <NavLink
                  zone="entete-menu"
                  role="menuitem"
                  href="/sectors"
                  onClick={() => setDropdownOpen(false)}
                  className="block px-4 py-1.5 text-sm text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:bg-neutral-50 focus-visible:text-neutral-900"
                >
                  {t('sectors')}
                </NavLink>
                <NavLink
                  zone="entete-menu"
                  role="menuitem"
                  href="/dossiers"
                  onClick={() => setDropdownOpen(false)}
                  className="block px-4 py-1.5 text-sm text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:bg-neutral-50 focus-visible:text-neutral-900"
                >
                  {t('dossiers')}
                </NavLink>
                <NavLink
                  zone="entete-menu"
                  role="menuitem"
                  href="/communes"
                  onClick={() => setDropdownOpen(false)}
                  className="block px-4 py-1.5 text-sm text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:bg-neutral-50 focus-visible:text-neutral-900"
                >
                  {t('communes')}
                </NavLink>

                <hr role="separator" className="my-1.5 border-neutral-100" />

                <NavLink
                  zone="entete-menu"
                  role="menuitem"
                  href="/understand"
                  onClick={() => setDropdownOpen(false)}
                  className="block px-4 py-1.5 text-sm text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:bg-neutral-50 focus-visible:text-neutral-900"
                >
                  {t('understand')}
                </NavLink>
                <NavLink
                  zone="entete-menu"
                  role="menuitem"
                  href="/timeline"
                  onClick={() => setDropdownOpen(false)}
                  className="block px-4 py-1.5 text-sm text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:bg-neutral-50 focus-visible:text-neutral-900"
                >
                  {t('timeline')}
                </NavLink>
                <NavLink
                  zone="entete-menu"
                  role="menuitem"
                  href="/radar"
                  onClick={() => setDropdownOpen(false)}
                  className="block px-4 py-1.5 text-sm text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:bg-neutral-50 focus-visible:text-neutral-900"
                >
                  {t('radar')}
                </NavLink>
                <NavLink
                  zone="entete-menu"
                  role="menuitem"
                  href="/glossary"
                  onClick={() => setDropdownOpen(false)}
                  className="block px-4 py-1.5 text-sm text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:bg-neutral-50 focus-visible:text-neutral-900"
                >
                  {t('glossary')}
                </NavLink>

                <hr role="separator" className="my-1.5 border-neutral-100" />

                <NavLink
                  zone="entete-menu"
                  role="menuitem"
                  href="/espresso"
                  onClick={() => setDropdownOpen(false)}
                  className="block px-4 py-1.5 text-sm text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:bg-neutral-50 focus-visible:text-neutral-900"
                >
                  Bruxelles Espresso
                </NavLink>
                <NavLink
                  zone="entete-menu"
                  role="menuitem"
                  href="/press"
                  onClick={() => setDropdownOpen(false)}
                  className="block px-4 py-1.5 text-sm text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:bg-neutral-50 focus-visible:text-neutral-900"
                >
                  {t('press')}
                </NavLink>
              </div>
            )}
          </div>

          <Search />
          {/* Soutien : famille `soutien-clic` (comme le bandeau), par `track()`
              pour garder la navigation client (voir nav-link.tsx). */}
          <Link
            href="/support"
            onClick={() => track('soutien-clic', { position: 'entete' })}
            className="inline-flex items-center gap-1.5 rounded-md border border-brand-700 px-3 py-1 text-xs font-medium text-brand-700 transition-colors hover:bg-brand-900 hover:text-neutral-50"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" /></svg>
            {t('support')}
          </Link>
          <LocaleSwitcher />
        </nav>

        {/* Sous lg, la loupe reste dans la barre, hors du menu (décision du
            29/09/2026). Cibles de 44 × 44 px ; la marge négative garde la
            hauteur de l'entête (la zone cliquable déborde sur son padding).
            Cette instance n'écoute pas Ctrl/Cmd+K : celle de la barre large
            s'en charge, et deux écouteurs ouvriraient deux dialogues. */}
        <div className="-my-1 -mr-2 flex items-center lg:hidden">
          <Search variante="icone" raccourciClavier={false} />
          <button
            ref={mobileToggleRef}
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
            aria-expanded={menuOpen}
            aria-label={t('menuLabel')}
          >
            {menuOpen ? (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div ref={mobileMenuRef} className="border-t border-neutral-100 px-4 pb-4 lg:hidden">
          <nav aria-label={t('menuLabel')} className="flex flex-col pt-3">
            <div className="pb-3">
              <Search raccourciClavier={false} />
            </div>

            <hr aria-hidden="true" className="border-neutral-100" />

            <NavLink zone="entete-mobile" href="/" onClick={() => setMenuOpen(false)} className="py-3 text-sm font-medium text-neutral-900">
              {t('home')}
            </NavLink>
            <NavLink zone="entete-mobile" href="/domains" onClick={() => setMenuOpen(false)} className="py-3 text-sm text-neutral-600 hover:text-neutral-900">
              {t('domains')}
            </NavLink>
            <NavLink zone="entete-mobile" href="/dashboard" onClick={() => setMenuOpen(false)} className="py-3 text-sm text-neutral-600 hover:text-neutral-900">
              {t('dashboard')}
            </NavLink>

            <hr aria-hidden="true" className="border-neutral-100" />

            {/* Explorer — accordion */}
            <button
              type="button"
              onClick={() => setMobileExplore(!mobileExplore)}
              className="flex w-full items-center justify-between py-3 text-sm text-neutral-600"
              aria-expanded={mobileExplore}
            >
              {t('explore')}
              <svg
                className={`h-4 w-4 text-neutral-500 transition-transform duration-300 ${mobileExplore ? 'rotate-180' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {mobileExplore && (
              <div className="flex flex-col pb-2">
                <NavLink zone="entete-mobile" href="/sectors" onClick={() => setMenuOpen(false)} className="py-2.5 pl-4 text-sm text-neutral-600 hover:text-neutral-900">
                  {t('sectors')}
                </NavLink>
                <NavLink zone="entete-mobile" href="/dossiers" onClick={() => setMenuOpen(false)} className="py-2.5 pl-4 text-sm text-neutral-600 hover:text-neutral-900">
                  {t('dossiers')}
                </NavLink>
                <NavLink zone="entete-mobile" href="/communes" onClick={() => setMenuOpen(false)} className="py-2.5 pl-4 text-sm text-neutral-600 hover:text-neutral-900">
                  {t('communes')}
                </NavLink>
                <hr aria-hidden="true" className="my-1 border-neutral-100" />
                <NavLink zone="entete-mobile" href="/understand" onClick={() => setMenuOpen(false)} className="py-2.5 pl-4 text-sm text-neutral-600 hover:text-neutral-900">
                  {t('understand')}
                </NavLink>
                <NavLink zone="entete-mobile" href="/timeline" onClick={() => setMenuOpen(false)} className="py-2.5 pl-4 text-sm text-neutral-600 hover:text-neutral-900">
                  {t('timeline')}
                </NavLink>
                <NavLink zone="entete-mobile" href="/radar" onClick={() => setMenuOpen(false)} className="py-2.5 pl-4 text-sm text-neutral-600 hover:text-neutral-900">
                  {t('radar')}
                </NavLink>
                <NavLink zone="entete-mobile" href="/glossary" onClick={() => setMenuOpen(false)} className="py-2.5 pl-4 text-sm text-neutral-600 hover:text-neutral-900">
                  {t('glossary')}
                </NavLink>
                <hr aria-hidden="true" className="my-1 border-neutral-100" />
                <NavLink zone="entete-mobile" href="/espresso" onClick={() => setMenuOpen(false)} className="py-2.5 pl-4 text-sm text-neutral-600 hover:text-neutral-900">
                  Bruxelles Espresso
                </NavLink>
                <NavLink zone="entete-mobile" href="/press" onClick={() => setMenuOpen(false)} className="py-2.5 pl-4 text-sm text-neutral-600 hover:text-neutral-900">
                  {t('press')}
                </NavLink>
              </div>
            )}

            <hr aria-hidden="true" className="border-neutral-100" />

            <Link
              href="/support"
              onClick={() => {
                track('soutien-clic', { position: 'entete-mobile' });
                setMenuOpen(false);
              }}
              className="my-3 inline-flex items-center justify-center gap-1.5 rounded-md border border-brand-700 px-4 py-2 text-sm font-medium text-brand-700 transition-colors hover:bg-brand-900 hover:text-neutral-50"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" /></svg>
              {t('support')}
            </Link>

            <div className="pt-3">
              <LocaleSwitcher />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
