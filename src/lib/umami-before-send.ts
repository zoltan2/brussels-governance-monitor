/**
 * Filtre des URL envoyées à Umami : on garde les UTM, on jette tout le reste.
 *
 * Deux exigences contraires, tenues ensemble depuis le 22/09/2026.
 *
 * 1. **Les jetons d'abonné ne doivent jamais partir.** Les liens des emails
 *    portent `?token=…`, valable un an (`src/lib/token.ts`), qui donne lecture
 *    de l'adresse et des thèmes d'un abonné et permet de le désabonner. L'audit
 *    du 21/09 (SEC-05) a constaté qu'ils s'inscrivaient dans la base Umami.
 * 2. **Les UTM doivent partir.** Le rapport hebdomadaire attribue les visites du
 *    digest (`utm_source=bgm-digest`) et des assistants par ce seul signal.
 *
 * La première correction, l'attribut `exclude-search` du traceur, tenait l'exigence 1 en
 * sacrifiant la 2 : le traceur vidait TOUTE la chaîne de requête. De plus, elle
 * n'était posée que sur deux des quatre endroits qui chargent le traceur.
 *
 * D'où une liste blanche, appliquée par le crochet `data-before-send` du
 * traceur. Vérifié dans le traceur servi le 22/09/2026 : avant chaque envoi,
 * `const n = window[nom]; if (typeof n === "function") e = await n(type, e)`,
 * et rien ne part si la fonction renvoie une valeur fausse.
 *
 * Règles, pour `url` ET `referrer` :
 * - même origine : on ne garde que les paramètres `utm_*` ; fragment supprimé ;
 * - autre origine (référent externe) : origine et chemin seulement ;
 * - URL illisible ou erreur : l'envoi est ANNULÉ. Une visite perdue vaut mieux
 *   qu'un jeton enregistré.
 *
 * Pages internes : les envois qui portent sur `/xx/admin`, `/xx/review` ou
 * `/xx/login` sont annulés (demande du 20/09/2026, livrée le 22/09). Ces pages
 * sont sous authentification et ne servent qu'à l'équipe : les compter
 * gonflait le trafic « direct ». Le traceur n'a pas d'option d'exclusion par
 * chemin (`data-domains` filtre l'hôte) ; le crochet la fournit, y compris lors
 * des navigations internes, puisqu'il reçoit l'URL de chaque envoi. `/refonte`,
 * public, reste mesuré.
 *
 * Pages vues en double (07/12/2026) : le traceur envoie une page vue à chaque
 * `pushState` ou `replaceState` qui change l'URL, fragment et paramètres
 * compris (traceur servi, SHA-256 be444c28 : `V!==X&&setTimeout(q,300)`).
 * Ouvrir le tiroir de preuve d'un dossier (`#proof-…`) en produisait donc une,
 * identique à la précédente une fois l'URL filtrée : 171 doublons à moins de
 * 5 s sur 5 255 pages vues en 14 jours, dont 112 sur des dossiers. Une page
 * vue (type `event` sans `name`) dont l'URL filtrée égale le référent filtré
 * est annulée. Les événements nommés et les mesures de performance passent.
 *
 * Le référent compte autant que l'URL : lors d'une navigation interne, Umami
 * envoie l'URL précédente comme référent. Un lecteur qui quitte sa page de
 * préférences ferait donc partir le jeton par ce champ.
 *
 * UTM retirées de la barre d'adresse (07/12/2026). Une adresse arrivée du
 * digest gardait `?utm_source=bgm-digest…` : copiée et transmise, elle
 * comptait chaque visite suivante comme une visite du digest. Le crochet
 * retire donc les `utm_*` de l'adresse affichée, APRÈS la visite :
 * - déclencheur : la visite de la page (type `event`, sans `name`, même
 *   chemin que la page), une seule fois par chargement. La charge utile est
 *   déjà construite et garde ses UTM ; le nettoyage est différé par
 *   `setTimeout`, donc après l'appel `fetch` (keepalive) du traceur, qui suit
 *   le crochet dans la même suite de microtâches ;
 * - `History.prototype.replaceState`, pas `history.replaceState` : le traceur
 *   enveloppe ce dernier et compterait une seconde visite, sans UTM, pour le
 *   changement d'adresse ; Next.js l'enveloppe aussi. L'état `history.state`
 *   de Next.js est repris tel quel ;
 * - surveillance pendant 10 s (toutes les 100 ms), tant que le lecteur reste
 *   sur la page d'arrivée : l'écriture initiale de Next.js à l'hydratation
 *   remet l'adresse d'origine si elle arrive après le nettoyage, et les UTM
 *   sont alors retirées de nouveau. Cette réécriture ne compte pas de visite :
 *   le traceur, qui n'a pas vu le nettoyage, compare l'adresse à celle qu'il
 *   connaît, identique. On n'attend pas l'état `__NA` de Next.js : sur les
 *   pages de fiche, un `replaceState(null, …)` (metrics-context.tsx) l'efface
 *   (constaté le 07/12/2026). Après 10 s, une adresse remise par Next.js
 *   garderait ses UTM, comme avant ce correctif ;
 * - les autres paramètres et le fragment restent. Envoi annulé (pages
 *   internes), traceur bloqué ou désactivé : aucun nettoyage.
 * Une erreur du nettoyage ne touche jamais l'envoi (try séparé).
 *
 * Le code tourne dans le navigateur, avant le traceur, en script en ligne :
 * c'est une chaîne, pas une fonction TypeScript, parce qu'une fonction
 * transpilée puis sérialisée par `toString()` dépendrait de la chaîne de build.
 * `umami-before-send.test.ts` exécute CETTE chaîne, pas une copie.
 */

/** Nom de la fonction globale, repris par `data-before-send`. */
export const UMAMI_BEFORE_SEND = 'bgmUmamiBeforeSend';

export const UMAMI_BEFORE_SEND_SCRIPT = `(function(){
function f(u){
var x=new URL(u,location.href);
if(x.origin!==location.origin){return x.origin+x.pathname;}
var q=new URLSearchParams();
x.searchParams.forEach(function(v,k){if(/^utm_[a-z]+$/.test(k)){q.append(k,v);}});
var s=q.toString();
return x.origin+x.pathname+(s?'?'+s:'');
}
var fait=false;
function nettoyer(chemin,n){
try{
if(location.pathname!==chemin){return;}
var h=window.history,H=window.History;
if(!h||!H||!H.prototype||typeof H.prototype.replaceState!=='function'){return;}
var x=new URL(location.href),q=new URLSearchParams(),u=false;
x.searchParams.forEach(function(v,k){if(/^utm_[a-z]+$/.test(k)){u=true;}else{q.append(k,v);}});
if(u){var s=q.toString();H.prototype.replaceState.call(h,h.state,'',x.pathname+(s?'?'+s:'')+x.hash);}
if(n>0){setTimeout(function(){nettoyer(chemin,n-1);},100);}
}catch(e){}
}
window.${UMAMI_BEFORE_SEND}=function(type,p){
try{
if(!p||typeof p!=='object'){return p;}
if(p.url&&/^\\/[a-z]{2}\\/(admin|review|login)(\\/|$)/.test(new URL(p.url,location.href).pathname)){return null;}
var vue=type==='event'&&!p.name&&!!p.url&&new URL(p.url,location.href).pathname===location.pathname;
if(p.url){p.url=f(p.url);}
if(p.referrer){p.referrer=f(p.referrer);}
try{if(vue&&!fait&&/[?&]utm_[a-z]+=/.test(location.search)){fait=true;var c=location.pathname;setTimeout(function(){nettoyer(c,100);},0);}}catch(e){}
if(type==='event'&&!p.name&&p.url&&p.referrer&&p.url===p.referrer){return null;}
return p;
}catch(e){return null;}
};
})();`;
