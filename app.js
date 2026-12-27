"use strict";

const CLE_DEMAIN = "makla.demain";
const $ = (id) => document.getElementById(id);

const CATEGORIES = {
  poulet: "Poulet",
  kefta: "Kefta",
  kefta_turque: "Kefta turque",
  poisson: "Poisson",
  soupe: "Soupe",
  legumineuse: "Légumineuses",
};

// Contenu de plats.json, vide tant qu'il n'est pas chargé.
let donnees = { portions_base: 2, unites: {}, placard_de_base: [], ingredients: {}, plats: [] };
// Copie en mémoire : le choix reste utilisable si le stockage est bloqué.
let choix = lireChoix();

function dateDemain() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
}

// Date locale au format AAAA-MM-JJ (toISOString donnerait la date UTC).
function formatCle(date) {
  const deux = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
}

function lireChoix() {
  try {
    return JSON.parse(localStorage.getItem(CLE_DEMAIN));
  } catch {
    return null;
  }
}

function enregistrerChoix(plat) {
  choix = plat ? { platId: plat.id, date: formatCle(dateDemain()) } : null;
  try {
    if (choix) localStorage.setItem(CLE_DEMAIN, JSON.stringify(choix));
    else localStorage.removeItem(CLE_DEMAIN);
  } catch {
    // Stockage indisponible (navigation privée) : le choix vaut pour cette visite.
  }
  afficher();
}

// Un choix fait pour un autre jour n'est plus valable.
function platDeDemain() {
  if (choix?.date !== formatCle(dateDemain())) return undefined;
  return donnees.plats.find((p) => p.id === choix.platId);
}

function element(balise, texte, classe) {
  const el = document.createElement(balise);
  if (texte !== undefined) el.textContent = texte;
  if (classe) el.className = classe;
  return el;
}

const PLURIELS = { piece: "pièces", gousse: "gousses", tranche: "tranches" };

function formatQuantite({ qte, unite }) {
  if (qte == null) return "";
  const nom = (qte >= 2 && PLURIELS[unite]) || donnees.unites[unite] || unite;
  return [qte.toLocaleString("fr-FR"), nom].filter(Boolean).join(" ");
}

function nomIngredient(id) {
  return donnees.ingredients[id]?.nom ?? id;
}

function nomCategorie(id) {
  return CATEGORIES[id] ?? id;
}

// Les temps sont facultatifs dans plats.json.
function formatInfos(plat) {
  const infos = [nomCategorie(plat.categorie)];
  const minutes = (plat.temps_preparation_min ?? 0) + (plat.temps_cuisson_min ?? 0);
  if (minutes) infos.push(`${minutes} min`);
  if (plat.a_tester) infos.push("à tester");
  return infos.join(", ");
}

// Minuscules et sans accents, pour que « puree » trouve « purée ».
function normaliser(texte) {
  return texte.normalize("NFD").replace(/\p{M}/gu, "").replace(/œ/gi, "oe").toLowerCase().trim();
}

function afficherDemain() {
  const plat = platDeDemain();
  const taches = plat?.la_veille ?? [];
  const jour = dateDemain().toLocaleDateString("fr-FR", {
    weekday: "long", day: "numeric", month: "long",
  });
  $("demain-date").textContent = plat ? `Demain, ${jour}, tu manges` : `Demain, ${jour}`;
  $("demain-titre").textContent = plat ? plat.nom : "On mange quoi demain ?";
  $("demain-detail").textContent = plat
    ? formatInfos(plat)
    : "Dis-moi ce que tu as, je te propose des plats.";
  $("demain-veille").hidden = taches.length === 0;
  $("demain-taches").replaceChildren(...taches.map((t) => element("li", t)));
  $("demain-courses").hidden = !plat;
  $("demain-changer").hidden = !plat;
}

function boutonChoisir(plat) {
  const bouton = element("button", undefined, "bouton");
  bouton.type = "button";
  bouton.dataset.platId = plat.id;
  bouton.addEventListener("click", () => {
    enregistrerChoix(plat);
    $("demain-titre").focus({ preventScroll: true });
    scrollTo({ top: 0 });
  });
  return bouton;
}

function creerPlat(plat) {
  const li = element("li");
  li.append(element("h3", plat.nom), element("p", formatInfos(plat), "infos"));

  if (plat.note) li.append(element("p", plat.note, "infos"));

  const lignes = [plat.viande, ...plat.indispensables].filter(Boolean);
  const details = element("details");
  const liste = element("ul", undefined, "ingredients");
  for (const ligne of lignes) {
    const item = element("li");
    const nom = element("span", nomIngredient(ligne.id));
    for (const autre of ligne.ou ?? []) {
      nom.append(element("small", `ou ${nomIngredient(autre.id)}, ${formatQuantite(autre)}`));
    }
    item.append(nom, element("span", formatQuantite(ligne)));
    liste.append(item);
  }
  details.append(element("summary", `Voir les ingrédients (${lignes.length})`), liste);
  if (plat.optionnels.length) {
    const noms = plat.optionnels.map(nomIngredient).join(", ");
    details.append(element("p", `En option : ${noms}`, "options"));
  }
  li.append(details);

  li.append(boutonChoisir(plat));
  return li;
}

function afficher() {
  afficherDemain();
  const choisi = platDeDemain()?.id;
  for (const bouton of document.querySelectorAll("[data-plat-id]")) {
    const actif = bouton.dataset.platId === choisi;
    bouton.setAttribute("aria-pressed", actif);
    bouton.textContent = actif ? "Prévu pour demain" : "Choisir pour demain";
  }
}

function filtrer() {
  const recherche = normaliser($("recherche").value);
  const categorie = $("categorie").value;
  let visibles = 0;
  donnees.plats.forEach((plat, i) => {
    const visible = (!categorie || plat.categorie === categorie)
      && normaliser(plat.nom).includes(recherche);
    $("plats").children[i].hidden = !visible;
    if (visible) visibles += 1;
  });
  $("plats-message").textContent = visibles === 0
    ? "Aucun plat trouvé."
    : `${visibles} ${visibles > 1 ? "plats" : "plat"}, quantités pour ${donnees.portions_base} personnes`;
}

async function demarrer() {
  afficher();
  try {
    const reponse = await fetch("plats.json");
    if (!reponse.ok) throw new Error(`plats.json : HTTP ${reponse.status}`);
    donnees = await reponse.json();
    $("plats").replaceChildren(...donnees.plats.map(creerPlat));
    const categories = [...new Set(donnees.plats.map((p) => p.categorie))];
    $("categorie").append(...categories.map((c) => new Option(nomCategorie(c), c)));
    $("filtres").hidden = false;
    filtrer();
    demarrerTrouver();
    afficher();
  } catch (erreur) {
    console.error(erreur);
    $("plats-message").textContent = location.protocol === "file:"
      ? "Les plats ne se chargent pas quand le fichier est ouvert directement. Suis le README pour lancer l'app."
      : "Impossible de charger les plats. Vérifie ta connexion puis recharge la page.";
  }
}

$("recherche").addEventListener("input", filtrer);
$("categorie").addEventListener("change", filtrer);
$("demain-changer").addEventListener("click", () => enregistrerChoix(null));

// L'app peut rester ouverte toute la nuit, ou le choix changer dans un autre onglet.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) afficher();
});
addEventListener("storage", () => {
  choix = lireChoix();
  afficher();
});

demarrer();
