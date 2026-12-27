"use strict";

// Images des plats et des ingrédients (Fluent Emoji, dossier images/).
// Un plat ou un ingrédient absent de ces listes prend l'image de sa catégorie ou de son rayon.

// Image principale, puis petite image en complément.
const IMAGES_PLATS = {
  kapsalon_poulet: ["🍟", "🥗"],
  durum_poulet: ["🌯", "🍗"],
  salade_burrata_poulet: ["🥗", "🍅"],
  tasty_crousty: ["🍚", "🍗"],
  quiche_poulet: ["🥧", "🍗"],
  lasagne_blanche_poulet: ["🧀", "🍗"],
  pates_champignons_poulet: ["🍝", "🍄"],
  gratin_pdt_poulet: ["🥔", "🧀"],
  brochettes_poulet_nature: ["🍢", "🍗"],
  brochettes_poulet_teriyaki: ["🍢", "🍯"],
  salade_poulet: ["🥗", "🍗"],
  nouilles_sautees_poulet: ["🍜", "🥕"],
  soupe_nouilles_poulet: ["🍜", "🍗"],
  raclette_poulet: ["🫕", "🍗"],
  cordon_bleu_frites: ["🍗", "🍟"],
  crepe_salee_poulet: ["🥞", "🍗"],
  legumes_sautes_poulet: ["🥘", "🫑"],
  sushis_poulet: ["🍣", "🥒"],
  sandwich_sushi_poulet: ["🍙", "🥑"],
  pilons_gratin: ["🍗", "🥔"],
  tajine_poulet: ["🥘", "🍋"],
  karaage_caramelise: ["🍗", "🍯"],
  pizza_poulet: ["🍕", "🍗"],
  lasagne_kefta: ["🧀", "🍅"],
  pates_kefta: ["🍝", "🍅"],
  gratin_kefta: ["🥔", "🧀"],
  moussaka_kefta: ["🍆", "🧀"],
  brochettes_kefta: ["🍢", "🍅"],
  durum_kefta: ["🌯", "🍅"],
  legumes_farcis_kefta: ["🫑", "🍚"],
  pizza_kefta: ["🍕", "🫑"],
  legumes_sautes_kefta: ["🥘", "🥕"],
  quiche_kefta: ["🥧", "🧀"],
  chakchouka_kefta: ["🍳", "🍅"],
  kumpir_kefta: ["🥔", "🌽"],
  crepe_salee_kefta: ["🥞", "🧀"],
  raclette_kefta: ["🫕", "🥔"],
  lompia_kefta: ["🥟", "🥕"],
  riz_legumes_kefta: ["🍚", "🥕"],
  risotto_kefta: ["🍛", "🧀"],
  sandwich_durum_kefta_turque: ["🥙", "🧅"],
  brochettes_kefta_turque: ["🍢", "🧅"],
  quiche_poisson: ["🥧", "🐟"],
  saumon_papillote: ["🐟", "🍋"],
  friture_poisson: ["🍤", "🍋"],
  moules_frites: ["🦪", "🍟"],
  poisson_blanc_legumes_frites: ["🐟", "🍟"],
  riz_legumes_poisson: ["🍚", "🐟"],
  sandwich_poisson_frit: ["🥪", "🐟"],
  soupe_champignons: ["🥣", "🍄"],
  soupe_legumes: ["🍲", "🥔"],
  soupe_julienne: ["🍲", "🥕"],
  soupe_poulet: ["🍲", "🍗"],
  soupe_poisson: ["🍲", "🐟"],
  soupe_potiron: ["🥣", "🌿"],
  soupe_carottes: ["🥣", "🥕"],
  soupe_poireaux: ["🥣", "🥬"],
  lentilles: ["🍲", "🫘"],
  bayssar: ["🥣", "🫒"],
  loubia: ["🥘", "🫘"],
};

const IMAGES_CATEGORIES = {
  poulet: ["🍗"],
  kefta: ["🧆"],
  kefta_turque: ["🥙"],
  poisson: ["🐟"],
  soupe: ["🍲"],
  legumineuse: ["🫘"],
};

const IMAGES_INGREDIENTS = {
  sel: "🧂", kefta: "🧆", kefta_turque: "🧆", saumon: "🍣", gambas: "🦐", calamar: "🦑",
  moules: "🦪", oignon: "🧅", oignon_vert: "🌿", ail: "🧄", tomate: "🍅", tomate_cerise: "🍅",
  concombre: "🥒", carotte: "🥕", courgette: "🥒", aubergine: "🍆", poivron: "🫑",
  champignon: "🍄", pomme_de_terre: "🥔", brocoli: "🥦", petit_pois: "🫛", avocat: "🥑",
  citron: "🍋", citron_confit: "🍋", gingembre: "🫚", gingembre_poudre: "🫚", persil: "🌿",
  coriandre: "🌿", basilic: "🌿", aneth: "🌿", origan: "🌿", thym: "🌿", laurier: "🍃",
  oeuf: "🥚", lait: "🥛", creme: "🥛", yaourt: "🥛", beurre: "🧈", frites: "🍟", riz: "🍚",
  riz_sushi: "🍚", riz_risotto: "🍚", pates: "🍝", feuille_lasagne: "🍝", nouilles: "🍜",
  vermicelle: "🍜", pain: "🍞", chapelure: "🍞", galette_ble: "🫓", pate_brisee: "🥧",
  pate_pizza: "🍕", sauce_tomate: "🥫", concentre_tomate: "🥫", bouillon_volaille: "🍲",
  bouillon_legumes: "🍲", bouillon_poisson: "🍲", feuille_nori: "🍙", miel: "🍯",
  lentille: "🫘", feve_seche: "🫘", pois_casse: "🫛", haricot_blanc: "🫘", mais: "🌽",
  olive: "🫒", cornichon: "🥒", oignon_frit: "🧅", sauce_ail: "🧄", sauce_piquante: "🌶️",
  paprika: "🌶️",
};

const IMAGES_RAYONS = {
  viandes: "🍗", poissons: "🐟", legumes: "🥬", cremerie: "🧀",
  feculents: "🌾", epicerie: "🫙", sauces: "🥣", epices: "🧂",
};

const IMAGES_VIANDES = {
  poulet: "🍗", kefta: "🧆", kefta_turque: "🥙", poisson: "🐟", sans: "🥦",
};

// Les images sont décoratives : le nom est toujours écrit à côté.
function creerImage(emoji) {
  const image = document.createElement("img");
  image.src = `images/${[...emoji].map((c) => c.codePointAt(0).toString(16)).join("-")}.webp`;
  image.alt = "";
  image.width = 256;
  image.height = 256;
  return image;
}

function imageIngredient(id, rayon) {
  return creerImage(IMAGES_INGREDIENTS[id] ?? IMAGES_RAYONS[rayon] ?? "🍴");
}

function imagePlat(plat) {
  const vignette = document.createElement("span");
  vignette.className = "vignette";
  const emojis = IMAGES_PLATS[plat.id] ?? IMAGES_CATEGORIES[plat.categorie] ?? ["🍴"];
  vignette.append(...emojis.map(creerImage));
  return vignette;
}
