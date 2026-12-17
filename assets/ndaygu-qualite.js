// Contrôle de la qualité d'un enregistrement, avant l'envoi.
// analyserVoix(échantillons Float32 entre -1 et 1, fréquence) renvoie :
//   snr        : écart en dB entre la voix et le bruit de fond (plus c'est haut, plus c'est propre)
//   parole     : secondes où l'on entend la voix
//   debutCoupe : la voix est déjà là au tout début (la personne a parlé avant d'appuyer)
//   finCoupee  : la voix est encore là à la toute fin (la personne a arrêté en parlant)
//   sature     : part des échantillons écrêtés (son trop fort)
//   pic        : niveau le plus fort (0 à 1)
function analyserVoix(x, taux) {
  const pas = Math.round(taux * 0.02); // tranches de 20 ms
  const db = [];
  let pic = 0, ecretes = 0;
  for (let i = 0; i + pas <= x.length; i += pas) {
    let s = 0;
    for (let j = i; j < i + pas; j++) {
      const v = x[j], a = v < 0 ? -v : v;
      s += v * v;
      if (a > pic) pic = a;
      if (a >= 0.985) ecretes++;
    }
    db.push(10 * Math.log10(s / pas + 1e-12));
  }
  const n = db.length;
  if (n < 10) return { snr: 0, parole: 0, debutCoupe: false, finCoupee: false, sature: 0, pic, duree: x.length / taux };
  const tries = db.slice().sort((a, b) => a - b);
  const centile = (p) => tries[Math.min(n - 1, Math.floor(p * n))];
  const bruit = centile(0.1), voix = centile(0.95);
  const snr = voix - bruit;
  const seuil = bruit + Math.max(6, 0.35 * snr);
  const parle = db.map((v) => v > seuil);
  // Parole : tranches au-dessus du seuil (les petits silences de moins de 200 ms comptent comme parole)
  let parole = 0, trou = 0;
  for (let i = 0; i < n; i++) {
    if (parle[i]) { parole += 1 + (trou <= 10 ? trou : 0); trou = 0; }
    else trou++;
  }
  // Début et fin : on saute les 60 premières et dernières ms (bruit du doigt sur l'écran),
  // puis on regarde si la voix occupe toute la tranche suivante (environ 140 ms).
  const plein = (de, a) => { for (let i = Math.max(0, de); i < Math.min(n, a); i++) if (!parle[i]) return false; return a > de; };
  const fort = snr >= 12; // sans vraie voix, on ne parle pas de coupure
  return {
    snr: Math.round(snr * 10) / 10,
    parole: parole * 0.02,
    debutCoupe: fort && plein(3, 10),
    finCoupee: fort && plein(n - 10, n - 3),
    sature: ecretes / x.length,
    pic,
    duree: x.length / taux,
  };
}

// Verdict pour une phrase lue (texte connu) ou une histoire (texte = null).
// bloque : message qui empêche de valider ; avertit : conseil qui laisse valider ; qualite : ok / bruit
function jugerVoix(a, texte) {
  // Nombre de lettres (une lettre adlam compte pour une, même si elle occupe deux caractères)
  const lettres = texte ? Array.from(texte.replace(/[\s.,;:!?؟'’"«»()\-–\u{1E95E}\u{1E95F}]/gu, "")).length : 0;
  if (a.duree < 0.5 || a.parole < 0.3 || a.snr < 8) return { bloque: "On n'entend pas de voix. Rapprochez-vous du téléphone et recommencez." };
  if (a.sature > 0.002) return { bloque: "Son saturé (trop fort). Éloignez un peu le téléphone et recommencez." };
  if (a.pic < 0.05) return { bloque: "Voix trop faible. Rapprochez-vous du téléphone et recommencez." };
  if (texte) {
    if (lettres >= 8 && a.parole < lettres / 20) return { bloque: "C'est trop court pour cette phrase : il manque peut-être des mots. Lisez toute la phrase et recommencez." };
    if (a.debutCoupe) return { bloque: "Le début semble coupé. Appuyez sur Enregistrer, attendez une seconde, puis lisez." };
    if (a.finCoupee) return { bloque: "La fin semble coupée. Attendez une seconde après le dernier mot avant d'appuyer sur Arrêter." };
  }
  if (a.snr < 20) return { avertit: "Il y a du bruit autour de vous. Si possible, allez dans un endroit plus calme.", qualite: "bruit" };
  if (texte && lettres >= 8 && a.parole > lettres / 3 + 4) return { avertit: "Longue pause ou hésitation. Réécoutez : si c'est bien, validez.", qualite: "ok" };
  return { qualite: "ok" };
}
