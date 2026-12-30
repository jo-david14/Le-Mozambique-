(function () {
  "use strict";
  var M = window.MOZ, racine = document.documentElement, en = racine.lang === "en", base = racine.dataset.base || "";
  function t(fr, an) { return en ? an : fr; }
  function $(id) { return document.getElementById(id); }
  var format = new Intl.NumberFormat(en ? "en-GB" : "fr-FR", { maximumFractionDigits: 2 });
  function nb(v) { return format.format(v); }
  function prov(n) { return en ? n.replace("Zambézia", "Zambezia") : n.replace("Zambézia", "Zambézie"); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
  function bulle(titre, lignes) { return ' data-bulle="' + esc("<b>" + titre + "</b>" + lignes) + '"'; }
  var L = M.vue[0], H = M.vue[1], D = M.districts;

  /* Thème, langue, menu */
  var boutonTheme = $("theme");
  function nommerTheme() { boutonTheme.textContent = racine.dataset.theme === "sombre" ? t("Mode clair", "Light mode") : t("Mode sombre", "Dark mode"); }
  boutonTheme.addEventListener("click", function () {
    racine.dataset.theme = racine.dataset.theme === "sombre" ? "clair" : "sombre";
    try { localStorage.setItem("theme", racine.dataset.theme); } catch (e) {}
    nommerTheme();
  });
  nommerTheme();

  var liens = [].slice.call(document.querySelectorAll(".lateral nav a"));
  var cibles = liens.map(function (a) { return $(a.getAttribute("href").slice(1)); });
  var langue = $("langue"), adresse = langue.getAttribute("href");
  // Ouvert depuis le disque, un dossier n'affiche pas sa page d'accueil : on la nomme
  if (location.protocol === "file:") adresse += "index.html";
  function suivre() {
    var actif = 0;
    cibles.forEach(function (c, i) { if (c.getBoundingClientRect().top < innerHeight * 0.3) actif = i; });
    if (innerHeight + scrollY >= document.body.scrollHeight - 4) actif = liens.length - 1;
    liens.forEach(function (a, i) {
      if (i === actif) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      a.classList.toggle("parent", i !== actif && a.parentNode.contains(liens[actif]));
    });
    langue.href = adresse + liens[actif].getAttribute("href");
  }
  addEventListener("scroll", suivre, { passive: true });
  langue.addEventListener("click", suivre);

  var menu = $("menu");
  function ouvrir(oui) {
    document.body.classList.toggle("menu-ouvert", oui);
    menu.setAttribute("aria-expanded", oui);
    if (oui) liens[0].focus();
  }
  menu.addEventListener("click", function () { ouvrir(!document.body.classList.contains("menu-ouvert")); });
  $("voile").addEventListener("click", function () { ouvrir(false); });
  $("lateral").addEventListener("click", function (e) { if (e.target.closest("nav a, .marque")) ouvrir(false); });
  addEventListener("keydown", function (e) {
    if (e.key === "Escape") { cacher(); if (document.body.classList.contains("menu-ouvert")) { ouvrir(false); menu.focus(); } }
  });

  /* Bulle d'information */
  var boite = $("bulle");
  function cacher() { boite.hidden = true; }
  function montrer(html, x, y) {
    boite.innerHTML = html; boite.hidden = false;
    var r = boite.getBoundingClientRect();
    boite.style.left = Math.max(8, Math.min(x + 14, innerWidth - r.width - 8)) + "px";
    boite.style.top = (y + 18 + r.height > innerHeight ? y - r.height - 12 : y + 18) + "px";
  }
  function survol(e) {
    var c = e.target.closest ? e.target.closest("[data-bulle]") : null;
    if (c) montrer(c.dataset.bulle, e.clientX, e.clientY); else cacher();
  }
  document.addEventListener("pointermove", survol);
  document.addEventListener("pointerdown", survol);
  addEventListener("scroll", cacher, { passive: true });

  /* Outils de dessin */
  function svg(l, h, dedans, titre) {
    return '<svg viewBox="0 0 ' + l + " " + h + '" role="img" aria-label="' + esc(titre) + '">' + dedans + "</svg>";
  }
  function txt(x, y, s, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" font-size="' + (o.t || 15) + '" text-anchor="' + (o.a || "start") + '"' +
      (o.g ? ' font-weight="600"' : "") + (o.c ? ' class="' + o.c + '"' : "") + ">" + s + "</text>";
  }
  function trait(x1, y1, x2, y2, o) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="var(--' + (o ? "doux" : "trait") + ')" stroke-width="' + (o ? 1.5 : 1) + '"' + (o ? ' stroke-dasharray="6 4"' : "") + "/>";
  }
  function colonne(x, y, l, h, c) {
    var r = Math.min(4, l / 2, h);
    return '<path class="marque-g" fill="var(--' + c + ')" d="M' + x + " " + (y + h) + "V" + (y + r) + "q0 " + -r + " " + r + " " + -r + "h" + (l - 2 * r) + "q" + r + " 0 " + r + " " + r + "V" + (y + h) + 'Z"/>';
  }
  function barre(x, y, l, h, c) {
    var r = Math.min(4, l);
    return '<path class="marque-g" fill="var(--' + c + ')" d="M' + x + " " + y + "h" + (l - r) + "q" + r + " 0 " + r + " " + r + "v" + (h - 2 * r) + "q0 " + r + " " + -r + " " + r + "h" + -(l - r) + 'Z"/>';
  }
  function cible(x, y, l, h) { return '<rect x="' + x + '" y="' + y + '" width="' + l + '" height="' + h + '" fill="transparent"/>'; }
  function limites() { return M.regions.map(function (r) { return '<path class="limite" d="' + r.d + '"/>'; }).join(""); }
  function image(nom) {
    return ["clair", "sombre"].map(function (th) {
      return '<image class="' + th + '-seul" href="' + base + "images/" + nom + "-" + th + '.webp" width="' + L + '" height="' + H + '" preserveAspectRatio="none"/>';
    }).join("");
  }
  var dessins = [];
  function graphique(id, f) {
    var el = $(id), avant = 0;
    function tracer() { var l = Math.round(el.clientWidth); if (l && l !== avant) { avant = l; el.innerHTML = f(l); } }
    dessins.push(tracer); tracer();
  }
  addEventListener("resize", function () { dessins.forEach(function (f) { f(); }); });

  /* Les deux cartes liées */
  var min = " min", choix = $("district"), lecture = $("lecture");
  function fiche(d) {
    return prov(d.r) + "<br>" + t("Pluie : ", "Rain: ") + nb(d.p) + t(" mm par an", " mm a year") + "<br>" + t("Marche : ", "Walk: ") + nb(d.a) + min;
  }
  document.querySelectorAll("[data-carte]").forEach(function (el) {
    el.innerHTML = svg(L, H, image(el.dataset.carte) + '<path d="' + M.lac + '" fill="var(--lac)"/>' + limites() +
      D.map(function (d, i) { return '<path class="zone" data-i="' + i + '"' + bulle(d.n, fiche(d)) + ' d="' + d.d + '"/>'; }).join("") +
      '<path class="selection"/>', el.dataset.carte === "pluie" ? t("Carte de la pluie moyenne par an", "Map of average yearly rainfall") : t("Carte du temps de marche jusqu'aux soins", "Map of walking time to care"));
    el.addEventListener("pointermove", function (e) { var z = e.target.closest(".zone"); if (z) choisir(+z.dataset.i); });
    el.addEventListener("pointerdown", function (e) { var z = e.target.closest(".zone"); if (z) choisir(+z.dataset.i); });
  });
  var contours = document.querySelectorAll(".selection"), courant = -1;
  function choisir(i) {
    if (i === courant) return;
    courant = i; choix.value = i;
    var d = D[i];
    contours.forEach(function (c) { c.setAttribute("d", d.d); });
    lecture.innerHTML = '<i class="cle" style="background:var(--pluie)"></i><b>' + nb(d.p) + t(" mm</b> de pluie par an, ", " mm</b> of rain a year, ") +
      '<i class="cle" style="background:var(--acces)"></i><b>' + nb(d.a) + t(" min</b> de marche", " min</b> on foot");
  }
  choix.innerHTML = D.map(function (d, i) { return '<option value="' + i + '">' + d.n + " (" + prov(d.r) + ")</option>"; }).join("");
  choix.addEventListener("change", function () { choisir(+choix.value); });
  choisir(D.findIndex(function (d) { return d.n === "Macomia"; }));

  /* Situation et provinces */
  var pays = { Mozambique: "Mozambique", Tanzania: t("Tanzanie", "Tanzania"), Malawi: "Malawi", Zambia: t("Zambie", "Zambia"), Zimbabwe: "Zimbabwe", "South Africa": t("Afrique du Sud", "South Africa"), eSwatini: "Eswatini", Swaziland: "Eswatini" };
  $("g-afrique").innerHTML = '<ul class="legende"><li><i style="background:var(--pluie)"></i>Mozambique</li><li><i style="background:var(--voisin)"></i>' + t("Pays voisins", "Neighbours") + "</li></ul>" +
    svg(M.vueAfrique[0], M.vueAfrique[1], M.afrique.map(function (a) {
      var n = pays[a.n];
      return '<path d="' + a.d + '" fill="var(--' + (a.n === "Mozambique" ? "pluie" : n ? "voisin" : "terre") + ')" stroke="var(--bord)" stroke-width=".8"' + (n ? bulle(n, a.n === "Mozambique" ? "" : t("Pays voisin", "Neighbour")) : "") + "/>";
    }).join(""), t("Carte de l'Afrique : le Mozambique est au sud-est du continent", "Map of Africa: Mozambique is in the south-east of the continent"));

  var decale = { Maputo: [62, 10, "start"], Gaza: [0, 0], Manica: [0, 20], Sofala: [6, 0] };
  $("g-provinces").innerHTML = svg(L, H, M.regions.map(function (r) {
    return '<path d="' + r.d + '" fill="var(--voisin)" stroke="var(--bord)" stroke-width="2"' + bulle(prov(r.n), nb(Math.round(r.pop / 1e5) / 10) + t(" millions d'habitants", " million people") + "<br>" + nb(r.km2) + " km²") + "/>";
  }).join("") + '<path d="' + M.lac + '" fill="var(--lac)"/>' + M.regions.map(function (r) {
    var k = decale[r.n] || [0, 0];
    return '<g pointer-events="none">' + txt(r.x + k[0], r.y + k[1], prov(r.n), { a: k[2] || "middle", t: 23, g: 1 }) + "</g>";
  }).join(""), t("Carte des dix provinces du Mozambique", "Map of the ten provinces of Mozambique"));

  /* Pluie : driftmap, avec les profils à la même échelle que la carte */
  graphique("g-drift", function (l) {
    var g = 44, e = Math.min(540 / H, (l - g) * 0.56 / L), w = L * e, h = H * e, bas = h + 34, hb = 130, x1 = g + w + 16, x2 = l - 12, a = 600, b = 1300, s = "", points = "";
    function X(v) { return x1 + (v - a) / (b - a) * (x2 - x1); }
    function Y(v) { return bas + hb - (v - a) / (b - a) * hb; }
    M.driftY.b.forEach(function (y) { s += trait(g, y * e, l, y * e); });
    M.driftX.b.forEach(function (x) { s += trait(g + x * e, 0, g + x * e, bas + hb); });
    (x2 - x1 > 200 ? [700, 900, 1100, 1300] : [700, 1100]).forEach(function (v) { s += trait(X(v), h, X(v), h + 6) + txt(X(v), h + 22, nb(v), { a: "middle", t: 14, c: "doux" }); });
    [700, 900, 1100, 1300].forEach(function (v) { s += trait(g, Y(v), g + w, Y(v)) + txt(g - 8, Y(v) + 5, nb(v), { a: "end", t: 14, c: "doux" }); });
    function profil(d, pos, noms) {
      var c = d.moy.map(function (v, i) { return (d.b[i] + d.b[i + 1]) / 2 * e; });
      [["med", "doux", 1], ["moy", "pluie", 0]].forEach(function (k) {
        var p = d[k[0]].map(function (v, i) { return pos(v, c[i]); });
        points += '<polyline fill="none" stroke="var(--' + k[1] + ')" stroke-width="2"' + (k[2] ? ' stroke-dasharray="5 4"' : "") + ' points="' + p.join(" ") + '"/>' + p.map(function (q) {
          return k[2] ? '<rect x="' + (q[0] - 4) + '" y="' + (q[1] - 4) + '" width="8" height="8" fill="var(--doux)" stroke="var(--fond)"/>' : '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="5" fill="var(--pluie)" stroke="var(--fond)"/>';
        }).join("");
      });
      d.moy.forEach(function (v, i) {
        var u = d.b[i] * e, t2 = d.b[i + 1] * e, info = bulle(noms + " " + (i + 1), t("Moyenne : ", "Mean: ") + nb(v) + " mm<br>" + t("Médiane : ", "Median: ") + nb(d.med[i]) + " mm<br>" + d.n[i] + " districts");
        points += "<g" + info + ">" + (d === M.driftY ? cible(x1, t2, l - x1, u - t2) : cible(g + u, bas, t2 - u, hb)) + "</g>";
      });
    }
    profil(M.driftY, function (v, c) { return [X(v), c]; }, t("Bande (1 = sud)", "Band (1 = south)"));
    profil(M.driftX, function (v, c) { return [g + c, Y(v)]; }, t("Bande (1 = ouest)", "Band (1 = west)"));
    return '<ul class="legende"><li><i class="rond" style="background:var(--pluie)"></i>' + t("Moyenne", "Mean") + '</li><li><i style="background:var(--doux)"></i>' + t("Médiane", "Median") + "</li></ul>" +
      svg(l, Math.ceil(bas + hb + 8), s + '<g transform="translate(' + g + ' 0) scale(' + e + ')">' + image("pluie") + "</g>" + points,
        t("Pluie moyenne par bande, du sud au nord : ", "Average rainfall by band, south to north: ") + M.driftY.moy.join(", ") + t(" mm ; d'ouest en est : ", " mm; west to east: ") + M.driftX.moy.join(", ") + " mm");
  });

  /* Végétation */
  function ndvi(d) { return d.v === null ? t("pas de valeur", "no value") : nb(d.v); }
  $("g-ndvi").innerHTML = svg(L, H, '<image href="' + base + 'images/ndvi.webp" width="' + L + '" height="' + H + '" preserveAspectRatio="none"/>' +
    D.filter(function (d) { return d.n !== "Lago Niassa"; }).map(function (d) { return '<path class="zone"' + bulle(d.n, prov(d.r) + "<br>" + t("NDVI : ", "NDVI: ") + ndvi(d)) + ' d="' + d.d + '"/>'; }).join(""),
    t("Carte du NDVI médian de janvier à mars 2023", "Map of median NDVI, January to March 2023"));

  /* Colonnes verticales */
  function colonnes(l, o) {
    var h = o.h || 300, g = 44, bas = h - 30, n = o.v.length, pas = (l - g) / n, ep = Math.min(24, pas - 2), u = (bas - 24) / o.max, s = "";
    o.axe.forEach(function (v) { s += trait(g, bas - v * u, l, bas - v * u) + txt(g - 8, bas - v * u + 5, nb(v), { a: "end", t: 14, c: "doux" }); });
    if (o.bord) { ep = pas - 2; }
    o.v.forEach(function (v, i) {
      var x = g + pas * i + (pas - ep) / 2;
      s += "<g" + o.bulle(v, i) + ">" + cible(g + pas * i, 0, pas, bas) + (v ? colonne(x, bas - v * u, ep, v * u, o.couleur(i)) : "") + "</g>";
      var e = o.nom(i, pas); if (e) s += txt(o.bord ? g + pas * i : x + ep / 2, bas + 20, e, { a: "middle", t: 14, c: "doux" });
      if (o.valeur(i, pas)) s += txt(x + ep / 2, bas - v * u - 7, nb(v), { a: "middle", g: 1 });
    });
    if (o.plus) s += o.plus(g, bas, u, pas);
    return svg(l, h, s, o.titre);
  }

  /* Accès aux soins */
  graphique("g-histo", function (l) {
    return colonnes(l, {
      v: M.histo, max: 38, h: 310, bord: 1, axe: [0, 10, 20, 30], titre: t("Nombre de districts par tranche de 20 minutes de marche, de 0 à 260 : ", "Number of districts by 20-minute step of walking time, 0 to 260: ") + M.histo.join(", "),
      couleur: function () { return "acces"; },
      nom: function (i, p) { return i % (p > 40 ? 1 : 3) ? "" : i * 20 + (i ? "" : min); }, valeur: function () { return false; },
      bulle: function (v, i) { return bulle(t("De ", "") + i * 20 + t(" à ", " to ") + (i + 1) * 20 + min, v + " district" + (v > 1 || v === 0 && en ? "s" : "")); },
      plus: function (g, bas, u, pas) {
        var x = g + M.resume.mediane / 20 * pas;
        return trait(x, 14, x, bas, 1) + txt(x + 8, 20, (l < 420 ? t("La moitié sous ", "Half below ") : t("La moitié des districts sont sous ", "Half of the districts are below ")) + Math.round(M.resume.mediane) + min, { g: 1 }) +
          (l > 420 ? txt(g + 12.5 * pas, bas - u - 12, "Macomia", { a: "middle", g: 1 }) : "");
      }
    });
  });

  function choro(couleur, info) {
    return D.map(function (d) { return '<path d="' + d.d + '" fill="var(--' + couleur(d) + ')" stroke="var(--bord)" stroke-width="1"' + bulle(d.n, prov(d.r) + "<br>" + info(d)) + "/>"; }).join("") +
      '<path d="' + M.lac + '" fill="var(--lac)" pointer-events="none"/>' + limites();
  }
  function legende(L2) { return '<ul class="legende">' + L2.map(function (k) { return '<li><i style="background:var(--' + k[0] + ')"></i>' + k[1] + "</li>"; }).join("") + "</ul>"; }
  var E = M.resume.enclavement;
  $("g-enclavement").innerHTML = legende([["e0", t("Moins de 20 %", "Under 20%") + " (" + E[0] + ")"], ["e1", t("De 20 à 50 %", "20 to 50%") + " (" + E[1] + ")"], ["e2", t("50 % et plus", "50% or more") + " (" + E[2] + ")"]]) +
    svg(L, H, choro(function (d) { return "e" + d.e; }, function (d) { return d.h + t(" % à plus d'une heure", "% more than an hour away"); }), t("Carte des districts selon la part d'habitants à plus d'une heure de marche", "Map of districts by share of people more than an hour's walk away"));

  function lignes(l, v, max, o) {
    var pas = 42, g = o.g, u = (l - g - 50) / max;
    return svg(l, v.length * pas, trait(g, 0, g, v.length * pas) + v.map(function (k, i) {
      var y = i * pas + pas / 2;
      return "<g" + bulle(k[0], k[3]) + ">" + cible(0, i * pas, l, pas) + txt(g - 10, y + 5, k[0], { a: "end", t: 16 }) + barre(g, y - 10, k[1] * u, 20, k[2]) + txt(g + k[1] * u + 8, y + 5, nb(k[1]), { g: 1 }) + "</g>";
    }).join(""), o.titre);
  }
  var types = { HH: ["hh", t("Trajet long, et long autour", "Long walk, long around too")], LL: ["ll", t("Trajet court, et court autour", "Short walk, short around too")], LH: ["lh", t("Trajet court, mais long autour", "Short walk, but long around")], "": ["terre", t("Rien de net", "Nothing clear")] };
  function lisa(cle) {
    var n = cle === "l" ? M.resume.lisa : M.resume.lisa_bh;
    $("g-lisa").innerHTML = legende(["HH", "LL", "LH", ""].filter(function (k) { return n[k]; }).map(function (k) { return [types[k][0], types[k][1] + " (" + n[k] + ")"]; })) +
      svg(L, H, choro(function (d) { return types[d[cle]][0]; }, function (d) { return nb(d.a) + t(" min de marche", " min on foot") + "<br>" + types[d[cle]][1]; }), t("Carte des groupes de districts voisins au temps de marche semblable", "Map of groups of neighbouring districts with similar walking times"));
  }
  lisa("l");
  var bascules = document.querySelectorAll("[data-lisa]");
  bascules.forEach(function (b) {
    b.addEventListener("click", function () { bascules.forEach(function (c) { c.setAttribute("aria-pressed", c === b); }); lisa(b.dataset.lisa); });
  });

  /* Les deux ensemble */
  graphique("g-moran", function (l) {
    var m = M.moran, v = [[t("Pluie", "Rainfall"), m.pluie, "pluie"], [t("Paludisme", "Malaria"), m.paludisme, "neutre"], [t("Densité", "Density"), m.densite, "neutre"], [t("Temps de marche", "Walking time"), m.acces, "acces"]];
    v.forEach(function (k) { k.push(t("Indice de Moran : ", "Moran's index: ") + nb(k[1])); });
    return lignes(l, v, 1, { g: 128, titre: t("Indice de Moran : ", "Moran's index: ") + v.map(function (k) { return k[0] + " " + nb(k[1]); }).join(", ") });
  });

  var R = M.residus.seuils;
  $("g-residus").innerHTML = legende([0, 1, 2, 3, 4, 5].map(function (i) {
    return ["r" + i, nb(R[i]) + t(" à ", " to ") + nb(R[i + 1]) + (i === 0 ? t(" : bien plus court que prévu", ": much shorter than predicted") : i === 5 ? t(" : bien plus long que prévu", ": much longer than predicted") : "")];
  })).replace("legende", "legende pile") + svg(L, H, choro(function (d) { return "r" + d.q; }, function (d) { return t("Résidu : ", "Residual: ") + nb(d.s) + "<br>" + nb(d.a) + t(" min de marche", " min on foot"); }), t("Carte des résidus de la régression du temps de marche", "Map of the residuals of the walking time regression"));

  /* Table des districts */
  var cols = [["n", t("District", "District")], ["r", "Province"], ["p", t("Pluie (mm par an)", "Rain (mm a year)")], ["a", t("Marche (min)", "Walk (min)")], ["h", t("À plus d'une heure (%)", "Over an hour away (%)")], ["pop", t("Population en 2020", "Population in 2020")], ["v", t("NDVI en 2023", "NDVI in 2023")]];
  var tri = "n", sens = 1, table = $("table"), cherche = $("cherche");
  table.innerHTML = "<thead><tr>" + cols.map(function (c, i) { return '<th scope="col" class="' + (i > 1 ? "num" : "") + '" data-c="' + c[0] + '"><button type="button">' + c[1] + "</button></th>"; }).join("") + "</tr></thead><tbody></tbody>";
  function plat(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function remplir() {
    var q = plat(cherche.value.trim());
    var v = D.filter(function (d) { return plat(d.n + " " + d.r + " " + prov(d.r)).indexOf(q) >= 0; }).sort(function (x, y) {
      if (x[tri] === null || y[tri] === null) return (x[tri] === null) - (y[tri] === null);
      return sens * (typeof x[tri] === "string" ? x[tri].localeCompare(y[tri]) : x[tri] - y[tri]);
    });
    table.tBodies[0].innerHTML = v.map(function (d) {
      return "<tr>" + cols.map(function (c, i) { return i > 1 ? '<td class="num">' + (d[c[0]] === null ? "–" : nb(d[c[0]])) + "</td>" : "<td>" + (i ? prov(d.r) : d.n) + "</td>"; }).join("") + "</tr>";
    }).join("") || '<tr><td colspan="7">' + t("Aucun district ne porte ce nom. Essayez avec moins de lettres.", "No district has this name. Try fewer letters.") + "</td></tr>";
    table.querySelectorAll("th").forEach(function (th) { th.setAttribute("aria-sort", th.dataset.c === tri ? (sens > 0 ? "ascending" : "descending") : "none"); });
  }
  table.tHead.addEventListener("click", function (e) {
    var th = e.target.closest("th"); if (!th) return;
    if (th.dataset.c === tri) sens = -sens; else { tri = th.dataset.c; sens = tri === "n" || tri === "r" ? 1 : -1; }
    remplir();
  });
  cherche.addEventListener("input", remplir);
  remplir(); suivre();
})();
