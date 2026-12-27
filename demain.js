'use strict';

// Écran « Demain » : choisir un plat, cocher ce qu'on a, voir les courses et la veille.
(() => {
  const CLE_PLAT = 'makla.demain'; // partagée avec l'accueil : { platId, date }
  const CLE_DETAILS = 'makla.demain.details'; // propre à cet écran
  const CLE_MAISON = 'makla.maison'; // écrite par l'accueil : ids des ingrédients présents
  const ETAPES = [['plat', 'Plat'], ['ingredients', 'Ingrédients'], ['courses', 'Courses et veille']];
  const CATEGORIES = {
    poulet: 'Poulet', kefta: 'Kefta', kefta_turque: 'Kefta turque',
    poisson: 'Poisson', soupe: 'Soupes', legumineuse: 'Légumineuses',
  };
  const RAYONS = {
    viandes: 'Viandes', poissons: 'Poissons', legumes: 'Fruits et légumes', cremerie: 'Crèmerie',
    feculents: 'Féculents', epicerie: 'Épicerie', sauces: 'Sauces', epices: 'Épices',
  };
  const MAX_PERSONNES = 12;

  const $ = (id) => document.getElementById(id);
  let donnees;
  let recherche = '';
  let categorie = '';
  let etat = neuf(null, dateLocale(1));

  // ---------- Dates et mémoire du téléphone ----------

  function dateLocale(decalage) {
    const d = new Date();
    d.setDate(d.getDate() + decalage);
    const deux = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
  }

  // deja : ingrédients cochés ; extras : optionnels à acheter ; pris : articles déjà dans le panier
  // faits : préparations de la veille terminées
  function neuf(platId, date, personnes = 2) {
    return { platId, date, personnes, deja: [], extras: [], pris: [], faits: [], maison: [] };
  }

  function lireMaison() {
    const ids = lire(CLE_MAISON);
    return Array.isArray(ids) ? ids : [];
  }

  // Part des ingrédients présents à la maison, remplaçants compris.
  function precocher() {
    etat.maison = lireMaison();
    etat.deja = lignes(plat()).flatMap((l) => choixPossibles(l)
      .filter((c) => etat.maison.includes(c.id)).map((c) => cleDeja(l, c)));
  }

  function lire(cle) {
    try { return JSON.parse(localStorage.getItem(cle)); } catch { return null; }
  }

  function enregistrer() {
    try {
      localStorage.setItem(CLE_PLAT, JSON.stringify({ platId: etat.platId, date: etat.date }));
      localStorage.setItem(CLE_DETAILS, JSON.stringify(etat));
    } catch { /* navigation privée : l'écran marche, sans mémoire */ }
  }

  function restaurer() {
    const choix = lire(CLE_PLAT);
    const details = lire(CLE_DETAILS);
    const personnes = Number.isInteger(details?.personnes)
      ? Math.min(MAX_PERSONNES, Math.max(1, details.personnes)) : donnees.portions_base;
    etat = neuf(null, dateLocale(1), personnes);
    // Un plat prévu pour aujourd'hui reste consultable ; plus ancien, il est oublié.
    if (!choix || ![dateLocale(0), dateLocale(1)].includes(choix.date)) return;
    if (!donnees.plats.some((p) => p.id === choix.platId)) return;
    etat = neuf(choix.platId, choix.date, personnes);
    if (details?.platId === choix.platId && details.date === choix.date) {
      for (const cle of ['deja', 'extras', 'pris', 'faits']) {
        if (Array.isArray(details[cle])) etat[cle] = details[cle];
      }
      etat.maison = Array.isArray(details.maison) ? details.maison : [];
      if (JSON.stringify(etat.maison) === JSON.stringify(lireMaison())) return;
    }
    precocher();
  }

  // ---------- Règles de plats.json ----------

  const plat = () => donnees.plats.find((p) => p.id === etat.platId);
  const image = (id) => imageIngredient(id, donnees.ingredients[id]?.rayon);
  const nom = (id) => donnees.ingredients[id]?.nom ?? id;
  const lignes = (p) => [p.viande, ...p.indispensables].filter(Boolean);
  const choixPossibles = (ligne) => [ligne, ...(ligne.ou ?? [])];
  const cleDeja = (ligne, choix) => `${ligne.id}>${choix.id}`;
  // Un seul ingrédient de la ligne suffit, le principal ou un remplaçant.
  const choixDispo = (ligne) => choixPossibles(ligne).find((c) => etat.deja.includes(cleDeja(ligne, c)));

  function quantite({ qte, unite }, pourAcheter = false) {
    if (qte == null) return '';
    let n = (qte * etat.personnes) / donnees.portions_base;
    if (unite === 'g' || unite === 'ml') n = Math.ceil(n / 5) * 5;
    else if (pourAcheter && ['piece', 'tranche', 'gousse'].includes(unite)) n = Math.ceil(n);
    else n = Math.ceil(n * 4) / 4;
    const libelle = donnees.unites[unite] ?? unite ?? '';
    const pluriel = n >= 2 && ['piece', 'tranche', 'gousse'].includes(unite) ? 's' : '';
    return `${n.toLocaleString('fr-FR')} ${libelle}${pluriel}`.trim();
  }

  function courses(p) {
    const articles = lignes(p).filter((l) => !choixDispo(l)).map((l) => ({
      id: l.id,
      quantite: quantite(l, true),
      remplacants: (l.ou ?? []).map((c) => `${nom(c.id)} (${quantite(c, true)})`),
    }));
    for (const id of p.optionnels) {
      if (etat.extras.includes(id)) articles.push({ id, quantite: '', remplacants: [] });
    }
    const connus = Object.keys(RAYONS);
    const autres = articles.map((a) => rayon(a.id)).filter((r) => !connus.includes(r));
    return [...connus, ...new Set(autres)]
      .map((r) => ({ nom: RAYONS[r] ?? r, articles: articles.filter((a) => rayon(a.id) === r) }))
      .filter((r) => r.articles.length);
  }
  const rayon = (id) => donnees.ingredients[id]?.rayon ?? 'Autres';

  // ---------- Affichage ----------

  // Les textes passent toujours par des nœuds texte, jamais par du HTML.
  function el(balise, props = {}, ...enfants) {
    const { class: classe, ...reste } = props;
    const noeud = document.createElement(balise);
    if (classe) noeud.className = classe;
    for (const [cle, valeur] of Object.entries(reste)) {
      if (cle.startsWith('on')) noeud.addEventListener(cle.slice(2), valeur);
      else if (cle in noeud) noeud[cle] = valeur;
      else noeud.setAttribute(cle, valeur);
    }
    noeud.append(...enfants.filter((e) => e != null && e !== false));
    return noeud;
  }

  function basculer(liste, valeur) {
    etat[liste] = etat[liste].includes(valeur)
      ? etat[liste].filter((v) => v !== valeur) : [...etat[liste], valeur];
    enregistrer();
  }

  function caseACocher(liste, valeur, libelle, detail, classe = '', image = null) {
    return el('label', { class: `d-ligne ${classe}` },
      el('input', { type: 'checkbox', checked: etat[liste].includes(valeur), onchange: () => { basculer(liste, valeur); majActions(); } }),
      image,
      el('span', { class: 'd-nom' }, libelle),
      detail && el('span', { class: 'd-detail' }, detail));
  }

  function temps(p) {
    return [[p.temps_preparation_min, 'de préparation'], [p.temps_cuisson_min, 'de cuisson']]
      .filter(([min]) => min > 0).map(([min, quoi]) => `${min} min ${quoi}`).join(', ');
  }

  const sansAccents = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').replace(/œ/gi, 'oe').toLowerCase();

  function ecranPlat() {
    const liste = el('ul', { class: 'd-plats' });
    const vide = el('p', { class: 'd-aide', role: 'status' });
    const presentes = [...new Set(donnees.plats.map((p) => p.categorie))];
    const filtres = el('div', { class: 'd-filtres', role: 'group', 'aria-label': 'Catégories' });

    const remplir = () => {
      const trouves = donnees.plats.filter((p) => (!categorie || p.categorie === categorie)
        && sansAccents(p.nom).includes(sansAccents(recherche.trim())));
      liste.replaceChildren(...trouves.map((p) => el('li', {},
        el('button', { type: 'button', class: 'd-plat', 'aria-pressed': String(p.id === etat.platId), onclick: () => choisir(p.id) },
          imagePlat(p),
          el('span', { class: 'd-nom' }, p.nom),
          el('span', { class: 'd-detail' }, p.id === etat.platId ? 'Choisi' : p.a_tester ? 'À tester' : '')))));
      vide.textContent = trouves.length ? '' : 'Aucun plat ne correspond. Essaie un autre mot ou une autre catégorie.';
      filtres.replaceChildren(...['', ...presentes].map((c) => el('button', {
        type: 'button', class: 'd-filtre', 'aria-pressed': String(c === categorie),
        onclick: () => { categorie = c; remplir(); },
      }, c ? CATEGORIES[c] ?? c : 'Tous')));
    };
    remplir();
    return [
      el('h2', {}, 'Quel plat veux‑tu préparer\u00a0?'),
      el('input', {
        type: 'search', class: 'd-recherche', placeholder: 'Chercher un plat', 'aria-label': 'Chercher un plat',
        value: recherche, oninput: (e) => { recherche = e.target.value; remplir(); },
      }),
      filtres, liste, vide,
    ];
  }

  function choisir(id) {
    const demain = dateLocale(1);
    if (id !== etat.platId || etat.date !== demain) {
      etat = neuf(id, demain, etat.personnes);
      precocher();
    }
    enregistrer();
    aller('ingredients');
  }

  function tete(p) {
    return [
      el('div', { class: 'd-tete' }, imagePlat(p), el('h2', {}, p.nom)),
      el('div', { class: 'd-choix' },
        el('a', { class: 'd-secondaire', href: 'index.html#propositions' }, 'Voir les autres plats'),
        el('button', { type: 'button', class: 'd-secondaire', onclick: annuler }, 'Annuler ce choix')),
    ];
  }

  function annuler() {
    try { localStorage.removeItem(CLE_PLAT); } catch { /* rien n'était enregistré */ }
    location.href = 'index.html';
  }

  function ecranIngredients() {
    const p = plat();
    const changer = (n) => () => { etat.personnes += n; enregistrer(); afficher(n > 0 ? 'plus' : 'moins'); };
    return [
      ...tete(p),
      el('p', { class: 'd-aide' }, [temps(p), p.note].filter(Boolean).join('. ')),
      el('div', { class: 'd-personnes', role: 'group', 'aria-label': 'Nombre de personnes' },
        el('button', { type: 'button', id: 'moins', 'aria-label': 'Une personne de moins', disabled: etat.personnes <= 1, onclick: changer(-1) }, '−'),
        el('span', { 'aria-live': 'polite' }, `${etat.personnes} personne${etat.personnes > 1 ? 's' : ''}`),
        el('button', { type: 'button', id: 'plus', 'aria-label': 'Une personne de plus', disabled: etat.personnes >= MAX_PERSONNES, onclick: changer(1) }, '+')),
      el('h3', {}, 'Coche ce que tu as déjà'),
      el('div', { class: 'd-liste' }, ...lignes(p).map((l) => el('div', { class: 'd-groupe' },
        ...choixPossibles(l).map((c, i) => caseACocher('deja', cleDeja(l, c), i ? `ou ${nom(c.id)}` : nom(c.id), quantite(c), i ? 'd-remplacant' : '', image(c.id)))))),
      el('p', { class: 'd-aide' }, `Supposés déjà chez toi : ${donnees.placard_de_base.map((id) => nom(id).toLowerCase()).join(', ')}.`),
      p.optionnels.length > 0 && el('h3', {}, 'Facultatif : coche ce que tu veux acheter'),
      p.optionnels.length > 0 && el('div', { class: 'd-liste' }, ...p.optionnels.map((id) => caseACocher('extras', id, nom(id), etat.maison.includes(id) ? 'à la maison' : '', '', image(id)))),
    ];
  }

  function ecranCourses() {
    const p = plat();
    const rayons = courses(p);
    const veille = p.la_veille ?? [];
    return [
      ...tete(p),
      el('p', { class: 'd-aide' }, `Pour ${etat.personnes} personne${etat.personnes > 1 ? 's' : ''}`),
      el('section', {},
        el('h3', {}, 'À acheter'),
        rayons.length === 0 && el('p', {}, 'Rien à acheter, tu as tout.'),
        ...rayons.map((r) => el('div', { class: 'd-rayon' }, el('h4', {}, r.nom),
          el('div', { class: 'd-liste' }, ...r.articles.map((a) => el('div', { class: 'd-groupe' },
            caseACocher('pris', a.id, nom(a.id), a.quantite, 'd-achat', image(a.id)),
            a.remplacants.length > 0 && el('p', { class: 'd-ou' }, `ou ${a.remplacants.join(', ou ')}`))))))),
      el('section', {},
        el('h3', {}, 'À préparer la veille'),
        veille.length === 0 && el('p', {}, 'Rien de particulier à faire la veille.'),
        veille.length > 0 && el('div', { class: 'd-liste' }, ...veille.map((t) => caseACocher('faits', t, t, '', 'd-achat'))),
        p.suppose?.includes('la_veille') && el('p', { class: 'd-aide' }, 'Étapes et temps estimés, à ajuster selon ta recette.')),
    ];
  }

  async function partager() {
    const p = plat();
    const texte = [`Courses pour ${p.nom} (${etat.personnes} pers.)`,
      ...courses(p).flatMap((r) => ['', r.nom, ...r.articles.filter((a) => !etat.pris.includes(a.id))
        .map((a) => `- ${nom(a.id)}${a.quantite ? ` : ${a.quantite}` : ''}`)])].join('\n');
    if (navigator.share) {
      try { await navigator.share({ text: texte }); return; } catch (e) {
        if (e.name === 'AbortError') return; // partage annulé ; sinon on copie
      }
    }
    let resultat = 'Liste copiée';
    try { await navigator.clipboard.writeText(texte); } catch { resultat = 'Copie impossible ici'; }
    $('partager')?.replaceChildren(resultat);
  }

  // ---------- Navigation ----------

  function etape() {
    const voulue = location.hash.slice(1);
    return plat() && ETAPES.some(([id]) => id === voulue) ? voulue : 'plat';
  }

  function aller(id) {
    if (location.hash === `#${id}`) afficher(); else location.hash = id;
  }

  function majActions() {
    const actions = $('actions');
    const ici = etape();
    const bouton = (texte, onclick, props = {}) => el('button', { type: 'button', class: 'bouton d-principal', onclick, ...props }, texte);
    actions.hidden = false;
    if (ici === 'ingredients') {
      const n = courses(plat()).reduce((total, r) => total + r.articles.length, 0);
      actions.replaceChildren(bouton(n ? `Voir la liste de courses (${n})` : 'Voir la préparation', () => aller('courses')));
    } else if (ici === 'courses' && courses(plat()).length) {
      actions.replaceChildren(bouton(navigator.share ? 'Partager la liste' : 'Copier la liste', partager, { id: 'partager' }));
    } else {
      actions.hidden = true;
    }
  }

  function afficher(focus) {
    if (!etat.platId) etat.date = dateLocale(1);
    const ici = etape();
    const aujourdhui = etat.platId && etat.date === dateLocale(0);
    $('titre').textContent = aujourdhui ? 'Aujourd’hui' : 'Demain';
    $('date').textContent = new Date(`${etat.date}T12:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    $('etapes').replaceChildren(...ETAPES.map(([id, libelle]) => el('button', {
      type: 'button', disabled: id !== 'plat' && !plat(), onclick: () => aller(id),
      ...(id === ici ? { 'aria-current': 'step' } : {}),
    }, libelle)));
    const contenu = { plat: ecranPlat, ingredients: ecranIngredients, courses: ecranCourses }[ici]();
    const bandeau = aujourdhui && el('p', { class: 'd-bandeau' },
      'Ce plat était prévu pour aujourd’hui. Choisis-en un autre dans « Plat » pour préparer demain.');
    $('ecran').replaceChildren(...[bandeau, ...contenu].filter(Boolean));
    majActions();
    if (typeof focus === 'string') $(focus)?.focus();
  }

  async function demarrer() {
    try {
      const reponse = await fetch('plats.json');
      if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
      donnees = await reponse.json();
      restaurer();
    } catch (e) {
      console.error(e);
      $('ecran').replaceChildren(
        el('p', {}, 'Impossible de charger les plats. Vérifie ta connexion, puis réessaie.'),
        el('button', { type: 'button', class: 'bouton d-principal', onclick: () => location.reload() }, 'Réessayer'));
      return;
    }
    addEventListener('hashchange', () => { afficher(); scrollTo(0, 0); $('titre').focus({ preventScroll: true }); });
    // La page peut rester ouverte toute la nuit, ou le plat changer depuis l'accueil.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      const choix = lire(CLE_PLAT);
      const change = choix && (choix.platId !== etat.platId || choix.date !== etat.date || choix.date < dateLocale(0));
      if (change || (choix && JSON.stringify(lireMaison()) !== JSON.stringify(etat.maison))) restaurer();
      afficher();
    });
    // Retour du navigateur : la page gardée en mémoire peut montrer un plat annulé.
    addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
    afficher();
  }

  demarrer();
})();
