/* =====================================================================
   LÉGAL — Réglages › « Légal » : mentions légales, confidentialité, conditions d'utilisation (6 langues).
   · Éditeur non professionnel : il garde l'anonymat (LCEN art. 6), l'hébergeur est nommé.
   · Pas de bandeau cookies : seul le stockage nécessaire au service est utilisé, aucun pistage.
   · Âge minimum 15 ans pour créer un compte (majorité numérique en France).
   · Avis masqué après signalements : l'auteur le voit et peut contester (DSA art. 16-17).
   · CONTACT : vide tant que l'adresse e-mail du projet n'existe pas (créée avec le nom définitif).
   ===================================================================== */
import "./legal.css";
import {el, btn, openSheet} from "../../core/dom";
import {t as T, tk, nb} from "../../i18n/i18n";
import {anyAffiliate, supportUrl} from "../money/money";

/** version des textes acceptés à l'inscription (gardée dans le compte) */
export const LEGAL_VERSION = "2026-12-06";
/** adresse de contact publique du projet (jamais l'adresse personnelle de l'éditeur) */
export const CONTACT = "";

export type LegalPage = "mentions" | "privacy" | "terms";
type Block = [string, string];

const TABS: [LegalPage, string][] = [["mentions", tk("Mentions légales")], ["privacy", tk("Confidentialité")], ["terms", tk("Conditions")]];

const PAGES: Record<LegalPage, Block[]> = {
  mentions: [
    [tk("Éditeur"), tk("Tuneaway est un projet personnel et gratuit, édité par un particulier, à titre non professionnel. Comme la loi le permet (LCEN, article 6), l'éditeur garde l'anonymat : ses coordonnées ont été communiquées à l'hébergeur.")],
    [tk("Hébergement du site"), tk("GitHub, Inc. (GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.")],
    [tk("Comptes et Communauté"), tk("Les comptes, les copies de données et la Communauté sont gérés avec Supabase, Inc. Les données sont stockées dans l'Union européenne.")],
    [tk("Musique, pochettes et marques"), tk("Les extraits, pochettes, noms d'artistes et marques appartiennent à leurs titulaires. Les extraits de 30 s sont fournis par Apple Music et Deezer. Les sources de chaque information sont détaillées dans Réglages › Sources & mentions.")],
  ],
  privacy: [
    [tk("En bref"), tk("Pas de publicité, pas de pistage, pas de revente de données. Sans compte, tes données ne quittent pas ton téléphone.")],
    [tk("Sans compte"), tk("Ta collection, tes bacs, tes coups de cœur, ton passeport et tes réglages restent dans la mémoire de ton téléphone. Tuneaway n'en reçoit aucune copie.")],
    [tk("Avec un compte"), tk("On garde ton e-mail, ton mot de passe (chiffré, jamais lisible) et une copie de tes données pour les retrouver sur tous tes appareils. C'est nécessaire au service que tu demandes en créant un compte.")],
    [tk("Communauté"), tk("Ton pseudo, ta photo et les avis que tu publies sont visibles par tout le monde. Un signalement est anonyme pour la personne signalée ; la modération le voit.")],
    [tk("Discogs"), tk("Si tu lies ton compte Discogs, un accès est gardé pour importer ta collection et ta wantlist. Tu peux délier à tout moment : l'accès est oublié.")],
    [tk("Services utilisés depuis ton téléphone"), tk("Pour les extraits, les pochettes, les histoires et les prix, ton téléphone contacte Apple, Deezer, MusicBrainz, Wikipédia, Wikidata et Discogs. Comme pour tout site, ils voient ton adresse IP. GitHub, qui sert les pages du site, aussi.")],
    [tk("Vérification anti-robot"), tk("Quand tu crées un compte ou que tu te connectes, un test de Cloudflare (Turnstile) vérifie que tu n'es pas un programme. Il voit ton adresse IP et des informations techniques sur ton navigateur, seulement à ce moment-là, sans cookie publicitaire.")],
    [tk("Cookies et stockage"), tk("Aucun cookie, ni publicitaire ni de mesure d'audience. Seul le stockage nécessaire au fonctionnement est utilisé (tes données, ta langue, ta connexion) : c'est pourquoi il n'y a pas de bandeau à accepter.")],
    [tk("Compter les visites"), tk("Pour savoir combien de personnes utilisent Tuneaway, ton téléphone envoie une fois par jour un simple « +1 visite aujourd'hui » à Supabase. Rien d'autre : ni identifiant, ni cookie, ni ce que tu fais dans l'appli. Seul le total de chaque jour est gardé.")],
    [tk("Durée"), tk("Tes données en ligne sont gardées tant que ton compte existe. Supprimer ton compte (Réglages › Compte) les efface.")],
    [tk("Tes droits"), tk("Tu peux accéder à tes données, les corriger, les effacer, les récupérer (Réglages › Exporter mes données) ou t'opposer à leur utilisation. Tu peux aussi saisir la CNIL (cnil.fr).")],
    [tk("Âge minimum"), tk("Il faut avoir 15 ans ou plus pour créer un compte.")],
  ],
  terms: [
    [tk("Le service"), tk("Tuneaway est gratuit : un atlas pour découvrir la musique du monde, avec des extraits de 30 s, une collection et une Communauté. Il peut évoluer, être interrompu ou s'arrêter.")],
    [tk("Ton compte"), tk("Il faut avoir 15 ans ou plus. Un compte par personne ; tu es responsable de ton mot de passe.")],
    [tk("Ce que tu publies"), tk("Tu restes l'auteur de tes avis et de ta photo. En les publiant, tu autorises Tuneaway à les afficher dans l'app tant qu'ils sont en ligne. Tu peux les supprimer quand tu veux.")],
    [tk("Interdit"), tk("Les contenus illégaux, haineux ou violents, le harcèlement, les informations personnelles sur d'autres personnes, la publicité, le spam et les contenus dont tu n'as pas les droits.")],
    [tk("Modération"), tk("Chacun peut signaler un avis, une photo ou un profil. Après 3 signalements de personnes différentes, le contenu est masqué en attendant une vérification. Son auteur le voit encore, avec la mention « Masqué ». En cas de manquements graves ou répétés, un compte peut être suspendu.")],
    [tk("Contester une décision"), tk("Si ton contenu a été masqué ou ton compte suspendu, tu peux contester en écrivant au contact ci-dessous. La décision est revue et sa raison t'est expliquée.")],
    [tk("Prix et liens"), tk("Les prix viennent de Discogs, en direct, à titre indicatif : ils ne sont jamais garantis. Tuneaway ne vend rien ; l'achat se fait chez le vendeur, à ses conditions.")],
    [tk("Responsabilité"), tk("Tuneaway est fourni tel quel, sans garantie de disponibilité. Les informations viennent de sources publiques et peuvent contenir des erreurs.")],
    [tk("Droit applicable"), tk("Ces conditions sont soumises au droit français.")],
  ],
};

const NO_CONTACT = tk("L'adresse de contact du projet arrive bientôt. En attendant : supprimer ton compte se fait dans Réglages › Compte, et « Signaler » est dans la Communauté.");

/** fiche « Légal » avec ses 3 onglets */
export function openLegal(page: LegalPage = "mentions") {
  const root = el("div", "sh-pad legal");
  root.append(el("div", "kick", T("Légal")), el("h2", "sh-h", "Tuneaway"));
  const seg = el("div", "seg legal-seg"); seg.setAttribute("role", "tablist"); seg.setAttribute("aria-label", T("Légal"));
  const body = el("div", "legal-body");
  let cur = page;
  const draw = () => {
    seg.querySelectorAll<HTMLButtonElement>("button").forEach(b => { const on = b.dataset.p === cur; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
    body.textContent = "";
    const add = (h: string, p: string) => { const s = el("section", "legal-sec"); s.append(el("h3", "", h), el("p", "", p)); body.appendChild(s); };
    PAGES[cur].forEach(([h, p]) => add(T(h), nb(T(p))));
    /* dons et affiliation : annoncés seulement quand ils sont allumés (money/config.ts) */
    if (cur === "terms" && anyAffiliate()) add(T("Liens affiliés"), nb(T("Certains liens (Apple Music, enseignes de disques) sont des liens affiliés : si tu achètes ou t'abonnes après les avoir touchés, Tuneaway peut recevoir une petite commission, sans aucun surcoût pour toi.")));
    if (cur === "terms" && supportUrl()) add(T("Dons"), nb(T("Les dons sont libres et ne débloquent aucune fonction. Ils passent par un service externe, qui applique ses propres conditions.")));
    add(T("Contact"), CONTACT || nb(T(NO_CONTACT)));          // l'adresse du projet, ou en attendant ce qui existe déjà dans l'app
    body.appendChild(el("p", "legal-date", T("Mise à jour : {0}", {0: "06/12/2026"})));
  };
  TABS.forEach(([id, name]) => { const b = btn(null, T(name), () => { cur = id; draw(); body.scrollIntoView({block: "nearest"}); }); b.dataset.p = id; b.setAttribute("role", "tab"); seg.appendChild(b); });
  root.append(seg, body);
  draw();
  openSheet(root, {tall: true, closeButton: true});
}

/** lien « Contester » sous un contenu masqué après signalements → conditions (modération, recours) */
export function appealLink() {
  return btn("acc-read legal-appeal", T("Contester"), e => { e.stopPropagation(); openLegal("terms"); });
}

/** Réglages › « Légal » : une ligne par texte */
export function drawLegal(row: (title: string, sub: string, control: HTMLElement) => void) {
  row(T("Mentions légales"), T("Qui édite Tuneaway, où il est hébergé."), btn("pill ghost", T("Lire"), () => openLegal("mentions")));
  row(T("Confidentialité"), T("Ce qui est gardé, où, et tes droits."), btn("pill ghost", T("Lire"), () => openLegal("privacy")));
  row(T("Conditions d'utilisation"), T("Les règles du compte et de la Communauté."), btn("pill ghost", T("Lire"), () => openLegal("terms")));
}
