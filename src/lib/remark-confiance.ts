// SPDX-License-Identifier: LicenseRef-SOURCE-AVAILABLE
// Copyright (c) 2024-2026 Advice That SRL. All rights reserved.

/**
 * Niveaux de confiance écrits dans le corps des fiches : un libellé par langue,
 * des valeurs traduites.
 *
 * Les fiches (domaines, secteurs, communes, dossiers) terminent souvent un
 * paragraphe par « Confiance : *estimated* ». La valeur est le code interne du
 * schéma (`official`, `estimated`, `unconfirmed`), affiché tel quel aux
 * lecteurs, et le libellé varie selon la fiche (« Vertrouwen » ou
 * « Betrouwbaarheid » en néerlandais, « Vertrauensniveau », « Zuverlässigkeit »
 * ou « Konfidenz » en allemand).
 *
 * Plutôt que de réécrire des centaines de fiches (et leurs dates de
 * modification), ce greffon remark corrige l'affichage à la compilation MDX :
 * - le libellé devient celui de la langue (`LIBELLE`) ;
 * - un code de valeur qui suit le libellé dans la même phrase est traduit
 *   (`VALEURS`, mêmes termes que `domains.confidence` dans `messages/`),
 *   en gardant l'italique ou le gras de la fiche.
 *
 * Rien n'est touché hors de ce motif : un « official » isolé dans une phrase
 * anglaise reste tel quel, et un libellé n'est réécrit que s'il est suivi d'une
 * valeur reconnue. La langue vient du nom du fichier (`*.fr.mdx`).
 */

export type Langue = 'fr' | 'nl' | 'en' | 'de';
type Code = 'official' | 'estimated' | 'unconfirmed';

export const LIBELLE: Record<Langue, string> = {
  fr: 'Confiance',
  nl: 'Betrouwbaarheid',
  en: 'Confidence',
  de: 'Vertrauen',
};

export const VALEURS: Record<Langue, Record<Code, string>> = {
  fr: { official: 'source officielle', estimated: 'estimation BGM', unconfirmed: 'non confirmé' },
  nl: { official: 'officiële bron', estimated: 'BGM-schatting', unconfirmed: 'niet bevestigd' },
  en: { official: 'official source', estimated: 'BGM estimate', unconfirmed: 'unconfirmed' },
  de: { official: 'offizielle Quelle', estimated: 'BGM-Schätzung', unconfirmed: 'unbestätigt' },
};

/** Toutes les variantes de libellé rencontrées dans les fiches, par langue. */
const VARIANTES: Record<Langue, string[]> = {
  fr: ['Niveau de confiance', 'Confiance'],
  nl: ['Betrouwbaarheidsniveau', 'Betrouwbaarheid', 'Vertrouwensniveau', 'Vertrouwen'],
  en: ['Confidence level', 'Confidence'],
  de: [
    'Vertrauensniveau',
    'Vertrauensstufe',
    'Vertrauensgrad',
    'Vertrauen',
    'Zuverlässigkeit',
    'Verlässlichkeit',
    'Konfidenz',
  ],
};

const CODE = /^(official|estimated|unconfirmed)\b/;

/**
 * Début d'une valeur déjà écrite dans la langue : le libellé est alors
 * normalisé, la valeur gardée telle quelle.
 */
const VALEUR_LOCALE =
  /^(officiel|officielle|estimée?|estimation|non confirmé|presse|officieel|officiële|geschat|niet bevestigd|pers|offiziell|amtlich|geschätzt|unbestätigt|nicht bestätigt|press)(?=[\s.,;:)]|$)/i;

function echapper(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function motifLibelle(langue: Langue): RegExp {
  const alternatives = VARIANTES[langue].map(echapper).join('|');
  // Libellé en début de texte ou après un séparateur, deux-points (espace
  // insécable ou non avant), espaces éventuels.
  return new RegExp(`(^|[\\s(.;])(${alternatives})([ \\u00a0\\u202f]?:[ \\u00a0\\u202f]*)`, 'g');
}

function traduireCode(code: string, langue: Langue): string {
  return VALEURS[langue][code as Code] ?? code;
}

/** Valeurs suivantes de la même phrase : « ; unconfirmed », « et estimated ». */
function motifSuite(langue: Langue): RegExp {
  const liaisons = { fr: 'et|ou|à', nl: 'en|of|tot', en: 'and|or|to', de: 'und|oder|bis' }[langue];
  // Lettres Unicode (drapeau u) : « à » n'est pas un caractère de mot pour \b.
  return new RegExp(
    `((?:[;,]|(?<!\\p{L})(?:${liaisons})(?!\\p{L}))[ \\u00a0\\u202f]*)(official|estimated|unconfirmed)\\b`,
    'gu',
  );
}

interface Noeud {
  type: string;
  value?: string;
  children?: Noeud[];
}

/**
 * Nœud qui porte une valeur seule : italique ou gras ne contenant qu'un texte
 * (renvoie ce texte), ou code en ligne (`official`, renvoyé lui-même).
 */
function texteSeul(n: Noeud | undefined): Noeud | null {
  if (n?.type === 'inlineCode') return n;
  if (!n || (n.type !== 'emphasis' && n.type !== 'strong')) return null;
  const enfants = n.children ?? [];
  if (enfants.length !== 1 || enfants[0].type !== 'text') return null;
  return enfants[0];
}

/** Position de la fin de phrase dans `s` à partir de `depuis`, ou -1. */
function finDePhrase(s: string, depuis: number): number {
  const m = /\.(\s|$)/.exec(s.slice(depuis));
  return m ? depuis + m.index : -1;
}

/**
 * Réécrit un texte. `actif` : une valeur de confiance a été vue plus tôt dans
 * la phrase. Renvoie le texte réécrit, le nouvel état, et si le texte finit
 * sur un libellé qui attend sa valeur dans le nœud suivant.
 */
function reecrireTexte(
  s: string,
  langue: Langue,
  actif: boolean,
  valeurSuivante: string | null,
): { texte: string; actif: boolean; attend: boolean } {
  let sortie = '';
  let curseur = 0;
  let attend = false;

  // Suites d'une phrase déjà ouverte dans un nœud précédent.
  if (actif) {
    const fin = finDePhrase(s, 0);
    const portee = fin === -1 ? s.length : fin;
    sortie += s.slice(0, portee).replace(motifSuite(langue), (_m, sep: string, code: string) => sep + traduireCode(code, langue));
    curseur = portee;
    actif = fin === -1;
  }

  const motif = motifLibelle(langue);
  motif.lastIndex = curseur;
  let m: RegExpExecArray | null;
  while ((m = motif.exec(s))) {
    const debutLibelle = m.index + m[1].length;
    const apres = m.index + m[0].length;
    const reste = s.slice(apres);
    const code = CODE.exec(reste);
    const enFin = reste.length === 0;
    const reconnu =
      code !== null ||
      VALEUR_LOCALE.test(reste) ||
      (enFin && valeurSuivante !== null && (CODE.test(valeurSuivante) || VALEUR_LOCALE.test(valeurSuivante)));
    if (!reconnu) continue;

    sortie += s.slice(curseur, debutLibelle) + LIBELLE[langue] + m[3];
    curseur = apres;
    if (enFin) {
      attend = true;
      actif = true;
      break;
    }
    if (code) {
      sortie += traduireCode(code[1], langue);
      curseur = apres + code[1].length;
    }
    // Suites dans la même phrase.
    const fin = finDePhrase(s, curseur);
    const portee = fin === -1 ? s.length : fin;
    sortie += s
      .slice(curseur, portee)
      .replace(motifSuite(langue), (_x, sep: string, c: string) => sep + traduireCode(c, langue));
    curseur = portee;
    actif = fin === -1;
    motif.lastIndex = curseur;
  }
  sortie += s.slice(curseur);
  return { texte: sortie, actif, attend };
}

function traiterEnfants(enfants: Noeud[], langue: Langue): void {
  let actif = false;
  let attend = false;
  for (let i = 0; i < enfants.length; i++) {
    const n = enfants[i];
    if (n.type === 'text' && typeof n.value === 'string') {
      const suivant = texteSeul(enfants[i + 1]);
      const r = reecrireTexte(n.value, langue, actif, suivant?.value ?? null);
      n.value = r.texte;
      actif = r.actif;
      attend = r.attend;
      continue;
    }
    const seul = texteSeul(n);
    if (seul && typeof seul.value === 'string' && (attend || actif)) {
      const code = CODE.exec(seul.value.trim());
      if (code && seul.value.trim() === code[1]) {
        seul.value = traduireCode(code[1], langue);
        // Un code interne en police de code devient du texte : la valeur
        // traduite n'est plus un identifiant.
        if (seul.type === 'inlineCode') seul.type = 'text';
      }
      attend = false;
      continue;
    }
    attend = false;
    if (n.children) {
      // Un lien ou un autre bloc : on descend, sans porter l'état de phrase.
      traiterEnfants(n.children, langue);
    }
  }
}

export function langueDuFichier(chemin: string | undefined): Langue | null {
  const m = chemin ? /\.(fr|nl|en|de)\.mdx?$/.exec(chemin) : null;
  return m ? (m[1] as Langue) : null;
}

/** Applique la réécriture à un arbre mdast, pour une langue donnée. */
export function normaliserConfiance(arbre: Noeud, langue: Langue): void {
  if (arbre.children) traiterEnfants(arbre.children, langue);
}

/** Greffon remark, branché dans `velite.config.ts` (`mdx.remarkPlugins`). */
export default function remarkConfiance() {
  return (arbre: Noeud, fichier: { path?: string; history?: string[] }) => {
    const langue = langueDuFichier(fichier.path ?? fichier.history?.[0]);
    if (langue) normaliserConfiance(arbre, langue);
  };
}
