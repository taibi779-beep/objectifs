"use strict";

// « Qu'est-ce que tu as ? » : une viande, les ingrédients à la maison, les plats réalisables.
// Chargé après images.js et avant app.js, dont ce fichier utilise les fonctions et les données.

const CLE_MAISON = "makla.maison"; // liste d'ids, lue aussi par demain.js
const CLE_VIANDE = "makla.viande";
const SANS_VIANDE = "sans";
const MAX_MANQUANTS = 2;
const GROUPES = {
  poulet: "Poulet",
  kefta: "Kefta",
  kefta_turque: "Kefta turque",
  poisson: "Poisson",
  [SANS_VIANDE]: "Sans viande",
};
const RAYONS = {
  legumes: "Fruits et légumes",
  cremerie: "Crèmerie",
  feculents: "Féculents",
  epicerie: "Épicerie",
  sauces: "Sauces",
  epices: "Épices",
  viandes: "Autres viandes",
  poissons: "Autres poissons",
};

let viande = lire(CLE_VIANDE);
let maison = lire(CLE_MAISON);
if (!Array.isArray(maison)) maison = [];

function lire(cle) {
  try {
    return JSON.parse(localStorage.getItem(cle));
  } catch {
    return null;
  }
}

function enregistrerMaison() {
  try {
    localStorage.setItem(CLE_VIANDE, JSON.stringify(viande));
    localStorage.setItem(CLE_MAISON, JSON.stringify(maison));
  } catch {
    // Stockage indisponible : les cases valent pour cette visite.
  }
}

// ---------- Règles de plats.json ----------

const possibilites = (ligne) => [ligne, ...(ligne.ou ?? [])];

function groupeViande(id) {
  if (donnees.ingredients[id]?.rayon === "poissons") return "poisson";
  if (id.endsWith("_poulet")) return "poulet";
  return id;
}

function platsDuGroupe(groupe) {
  return donnees.plats.filter((plat) => (plat.viande
    ? possibilites(plat.viande).some((v) => groupeViande(v.id) === groupe)
    : groupe === SANS_VIANDE));
}

// Les morceaux ou poissons du groupe, par exemple blanc et cuisse pour le poulet.
function morceaux(groupe) {
  const ids = platsDuGroupe(groupe)
    .flatMap((plat) => (plat.viande ? possibilites(plat.viande) : []))
    .map((v) => v.id)
    .filter((id) => groupeViande(id) === groupe);
  return [...new Set(ids)];
}

const aLaMaison = (id) => maison.includes(id) || donnees.placard_de_base.includes(id);

function lignesManquantes(plat) {
  return plat.indispensables.filter((l) => !possibilites(l).some((c) => aLaMaison(c.id)));
}

// Les plats dont la viande convient, du plus complet au moins complet.
function propositions() {
  return platsDuGroupe(viande)
    .filter((p) => !p.viande || possibilites(p.viande).some((v) => maison.includes(v.id)))
    .map((plat) => ({ plat, manque: lignesManquantes(plat) }))
    .sort((a, b) => a.manque.length - b.manque.length);
}

// Une seule viande à la fois. Tous les morceaux de poulet sont cochés au départ ;
// pour le poisson, c'est à préciser.
function choisirViande(groupe) {
  const autres = Object.keys(GROUPES).filter((g) => g !== groupe).flatMap(morceaux);
  maison = maison.filter((id) => !autres.includes(id));
  if (groupe !== "poisson") maison = [...new Set([...maison, ...morceaux(groupe)])];
  viande = groupe;
  enregistrerMaison();
}

// ---------- Affichage ----------

function pastille(type, nom, texte, image, coche, surChangement) {
  const label = element("label", undefined, "pastille");
  const champ = element("input");
  champ.type = type;
  champ.name = nom;
  champ.checked = coche;
  champ.addEventListener("change", () => surChangement(champ.checked));
  const contenu = element("span");
  contenu.append(image, texte);
  label.append(champ, contenu);
  return label;
}

function groupePastilles(titre, pastilles) {
  const groupe = element("fieldset", undefined, "pastilles");
  groupe.append(element("legend", titre), ...pastilles);
  return groupe;
}

function pastilleIngredient(id) {
  return pastille("checkbox", "maison", nomIngredient(id), imageDe(id), maison.includes(id), (coche) => {
    maison = maison.filter((i) => i !== id);
    if (coche) maison.push(id);
    enregistrerMaison();
    afficherPropositions();
  });
}

function afficherViandes() {
  const groupes = Object.keys(GROUPES).filter((g) => platsDuGroupe(g).length);
  if (!groupes.includes(viande)) viande = null;
  $("viandes").replaceChildren(groupePastilles("Ta viande ou ton poisson", groupes.map((g) => (
    pastille("radio", "viande", GROUPES[g], creerImage(IMAGES_VIANDES[g]), g === viande, () => {
      choisirViande(g);
      afficherIngredients();
    })
  ))));
}

function afficherIngredients() {
  $("maison").hidden = !viande;
  if (!viande) return;

  // Les ingrédients utiles à ces plats, les plus fréquents d'abord.
  const frequences = new Map();
  for (const plat of platsDuGroupe(viande)) {
    for (const { id } of plat.indispensables.flatMap(possibilites)) {
      frequences.set(id, (frequences.get(id) ?? 0) + 1);
    }
  }
  const choixViande = morceaux(viande);
  const ids = [...frequences.keys()]
    .filter((id) => !donnees.placard_de_base.includes(id) && !choixViande.includes(id))
    .sort((a, b) => frequences.get(b) - frequences.get(a));

  const blocs = Object.entries(RAYONS)
    .map(([rayon, titre]) => [titre, ids.filter((id) => donnees.ingredients[id]?.rayon === rayon)])
    .filter(([, liste]) => liste.length)
    .map(([titre, liste]) => groupePastilles(titre, liste.map(pastilleIngredient)));
  if (choixViande.length > 1) {
    const titre = viande === "poisson" ? "Quel poisson ?" : "Décoche les morceaux que tu n'as pas";
    blocs.unshift(groupePastilles(titre, choixViande.map(pastilleIngredient)));
  }
  $("maison-ingredients").replaceChildren(...blocs);
  $("maison-placard").textContent = `Je compte toujours ${
    donnees.placard_de_base.map((id) => nomIngredient(id).toLowerCase()).join(", ")}.`;
  afficherPropositions();
}

// Les cases cochées, sans compter la viande.
function ingredientsCoches() {
  const choixViande = morceaux(viande);
  return maison.filter((id) => !choixViande.includes(id));
}

function creerProposition({ plat, manque }) {
  const li = element("li");
  const infos = [formatTemps(plat), plat.a_tester && "à tester"].filter(Boolean).join(", ");
  li.append(imagePlat(plat), element("h4", plat.nom), element("p", infos, "infos"));
  if (manque.length) {
    const noms = manque.map((l) => possibilites(l).map((c) => nomIngredient(c.id)).join(" ou "));
    li.append(element("p", `Il manque : ${noms.join(", ")}`));
  }
  li.append(boutonChoisir(plat));
  return li;
}

function afficherPropositions() {
  const liste = propositions();
  const faisables = liste.filter((p) => p.manque.length === 0);
  const presque = liste.filter((p) => p.manque.length > 0 && p.manque.length <= MAX_MANQUANTS);
  const n = faisables.length;

  $("faisables").replaceChildren(...faisables.map(creerProposition));
  $("faisables-vide").hidden = n > 0;
  $("faisables-vide").textContent = liste.length
    ? "Rien de complet avec ces ingrédients. Coches-en d'autres."
    : "Précise d'abord ta viande ou ton poisson plus haut.";
  $("presque").replaceChildren(...presque.map(creerProposition));
  $("presque-bloc").hidden = presque.length === 0;
  $("voir-plats").textContent = n
    ? `Voir ${n > 1 ? `les ${n} plats possibles` : "le plat possible"}`
    : "Aucun plat complet pour l'instant";
  $("tout-decocher").hidden = ingredientsCoches().length === 0;
  afficher();
}

function demarrerTrouver() {
  afficherViandes();
  afficherIngredients();
  $("trouver").hidden = false;
  // Lien « Voir les autres plats » de l'écran « Demain ».
  if (location.hash === "#propositions") $(viande ? "propositions" : "trouver").scrollIntoView();
  $("voir-plats").addEventListener("click", () => {
    $("propositions-titre").focus({ preventScroll: true });
    $("propositions").scrollIntoView();
  });
  $("tout-decocher").addEventListener("click", () => {
    const coches = ingredientsCoches();
    maison = maison.filter((id) => !coches.includes(id));
    enregistrerMaison();
    afficherIngredients();
  });
}
