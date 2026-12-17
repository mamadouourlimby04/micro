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
  let promesse = null, pret = null;
  window.NdayguAppareil = {
    // Tout (appareil + lieu) ; le lieu n'est demandé qu'une fois par page.
    info: function () {
      if (!promesse) promesse = lieu().then((l) => (pret = Object.assign(appareil(), l)));
      return promesse;
    },
    // Ce qui est déjà connu, sans attendre (le lieu seulement s'il est déjà arrivé).
    vite: function () { return pret || appareil(); },
  };
})();
