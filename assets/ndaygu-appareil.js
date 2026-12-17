// Ndaygu · description de l'appareil pour le journal de sécurité des pages privées.
// Rien n'est demandé à la personne : type d'appareil, navigateur, langue, fuseau, écran,
// un numéro tiré au hasard et gardé sur l'appareil, et le lieu approximatif d'après l'adresse internet.
(function () {
  "use strict";
  function appareil() {
    const ua = navigator.userAgent;
    const sys = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows"
      : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "autre";
    const nav = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung" : /CriOS|Chrome\//.test(ua) ? "Chrome"
      : /FxiOS|Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "autre";
    let id = "";
    try {
      id = localStorage.getItem("acces_appareil") || "";
      if (!id) { id = Math.random().toString(36).slice(2, 8); localStorage.setItem("acces_appareil", id); }
    } catch (e) {}
    let fuseau = "";
    try { fuseau = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    return { appareil: sys + " · " + nav, langue: navigator.language || "", fuseau: fuseau, ecran: screen.width + "×" + screen.height, id: id };
  }
  async function lire(url) {
    const arret = new AbortController();
    setTimeout(() => arret.abort(), 4000);
    return (await fetch(url, { signal: arret.signal })).json();
  }
  // Lieu approximatif : service GeoJS, sinon freeipapi ; rien si les deux échouent.
  async function lieu() {
    try {
      const j = await lire("https://get.geojs.io/v1/ip/geo.json");
      if (j.ip) return { ip: j.ip, ville: [j.city, j.region].filter(Boolean).join(", "), pays: j.country || "", operateur: j.organization_name || "" };
    } catch (e) {}
    try {
      const j = await lire("https://freeipapi.com/api/json");
      if (j.ipAddress) return { ip: j.ipAddress, ville: [j.cityName, j.regionName].filter(Boolean).join(", "), pays: j.countryName || "", operateur: j.asnOrganization || "" };
    } catch (e) {}
    return {};
  }
  // Fenêtre « code reçu par e-mail ». Renvoie le code tapé, ou null si la personne annule.
  function demanderCode(message, explication) {
    return new Promise((fin) => {
      const fond = document.createElement("div");
      fond.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(40,25,10,.45);display:flex;align-items:center;justify-content:center;padding:16px";
      const boite = document.createElement("form");
      boite.style.cssText = "background:var(--carte,#fffaf1);color:var(--encre,#2a1d12);border:1px solid var(--ligne,#e6d5b8);border-radius:22px;padding:22px 20px;width:100%;max-width:360px;box-shadow:0 18px 40px -18px rgba(0,0,0,.5);font:inherit";
      const titre = document.createElement("h3"); titre.textContent = "Code de vérification"; titre.style.cssText = "margin:0 0 8px;font:400 22px/1.15 var(--titre,serif)";
      const texte = document.createElement("p"); texte.style.cssText = "margin:0 0 12px;font-size:15px;color:var(--doux,#6b5a48)";
      texte.textContent = explication || "Nouvel appareil : un code à 6 chiffres vient d'être envoyé sur votre boîte Gmail (compte du script). Tapez-le ici. Cet appareil ne le demandera plus.";
      const champ = document.createElement("input");
      champ.inputMode = "numeric"; champ.autocomplete = "one-time-code"; champ.maxLength = 6; champ.placeholder = "000000";
      champ.style.cssText = "width:100%;box-sizing:border-box;font:inherit;font-size:26px;letter-spacing:.35em;text-align:center;padding:10px;border:1.5px solid var(--ligne,#e6d5b8);border-radius:14px;background:var(--fond,#f7f0e2);color:inherit";
      const erreur = document.createElement("p"); erreur.textContent = message || ""; erreur.style.cssText = "min-height:1.2em;margin:8px 0;color:var(--rouge,#b3261e);font-weight:700;font-size:14px";
      const ok = document.createElement("button"); ok.type = "submit"; ok.textContent = "Valider";
      ok.style.cssText = "width:100%;min-height:48px;border:0;border-radius:99px;background:var(--rouille,#b0501a);color:#fff;font:inherit;font-weight:700;font-size:17px;cursor:pointer";
      const non = document.createElement("button"); non.type = "button"; non.textContent = "Annuler";
      non.style.cssText = "width:100%;min-height:44px;margin-top:8px;border:1px solid var(--ligne,#e6d5b8);border-radius:99px;background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer";
      boite.append(titre, texte, champ, erreur, ok, non);
      fond.append(boite); document.body.append(fond);
      setTimeout(() => champ.focus(), 50);
      const fermer = (v) => { fond.remove(); fin(v); };
      boite.onsubmit = (e) => { e.preventDefault(); const v = champ.value.replace(/\D/g, ""); if (v.length !== 6) { erreur.textContent = "Le code a 6 chiffres."; return; } fermer(v); };
      non.onclick = () => fermer(null);
    });
  }
  const JETON = "ndaygu_jeton_gestion";
  // Appel de gestion (Suivi, Créer) : ajoute le jeton de l'appareil et sa description ;
  // si le script demande un code (nouvel appareil), ouvre la fenêtre, vérifie le code, puis refait l'appel.
  async function gestion(url, corps) {
    const envoi = async (c) => {
      let jeton = ""; try { jeton = localStorage.getItem(JETON) || ""; } catch (e) {}
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(Object.assign({}, c, { jeton: jeton, info: window.NdayguAppareil.vite() })) });
      return r.json();
    };
    const j = await envoi(corps);
    if (!j.code_requis) return j;
    let message = "";
    for (;;) {
      const code = await demanderCode(message);
      if (code === null) return { ok: false, erreur: "Code de vérification non saisi." };
      const v = await envoi({ type: "admin", action: "verifier_code", cle: corps.cle, code_verif: code });
      if (v.ok && v.jeton) { try { localStorage.setItem(JETON, v.jeton); } catch (e) {} return envoi(corps); }
      // « Code faux (n essais restants) » : on redemande ; tout le reste (code expiré, annulé, blocage) : on s'arrête.
      if (!/^Code faux \(/.test(v.erreur || "")) return { ok: false, erreur: v.erreur || "Erreur du serveur" };
      message = v.erreur;
    }
  }
  let promesse = null, pret = null;
  window.NdayguAppareil = {
    // Tout (appareil + lieu) ; le lieu n'est demandé qu'une fois par page.
    info: function () {
      if (!promesse) promesse = lieu().then((l) => (pret = Object.assign(appareil(), l)));
      return promesse;
    },
    // Ce qui est déjà connu, sans attendre (le lieu seulement s'il est déjà arrivé).
    vite: function () { return pret || appareil(); },
    gestion: gestion,
    demanderCode: demanderCode,
  };
})();
