// Animations de Ndaygu : elles ne font qu'ajouter du mouvement, la page marche pareil sans elles.
(function () {
  const racine = document.documentElement;
  if (racine.ndaygAnim) return;
  racine.ndaygAnim = true;
  const reduit = matchMedia("(prefers-reduced-motion: reduce)");
  const calme = () => reduit.matches;

  // 1. Vague au toucher sur les boutons et liens-boutons
  document.addEventListener("pointerdown", (e) => {
    if (calme() || e.button > 0) return;
    const h = e.target.closest && e.target.closest("button,.apr-l,a.btn");
    if (!h || h.disabled) return;
    const r = h.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, s = document.createElement("span");
    h.classList.add("vague-hote");
    s.className = "vague"; s.setAttribute("aria-hidden", "true");
    s.style.cssText = "width:" + d + "px;height:" + d + "px;left:" + (e.clientX - r.left - d / 2) + "px;top:" + (e.clientY - r.top - d / 2) + "px";
    h.append(s); setTimeout(() => s.remove(), 700);
  }, { passive: true });

  // 2. Le logo de Ndaygu roule comme une roue sur la barre du haut
  function rouler(images, duree) {
    const mk = document.querySelector(".mk"), barre = document.querySelector(".bar-in");
    if (calme() || !mk || !barre || !mk.animate) return;
    if (mk.getAnimations && mk.getAnimations().length) return;
    const b = barre.getBoundingClientRect(), m = mk.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(barre).paddingRight) || 16;
    const x = Math.max(0, b.right - pad - m.right);
    if (!x || !m.width) return;
    const a = x / (Math.PI * m.width) * 360;
    mk.animate(images(x, a), { duration: duree, easing: "cubic-bezier(.45,.05,.25,1)" });
  }
  // À l'ouverture : il arrive du bord droit et roule jusqu'à sa place
  rouler((x, a) => [{ transform: "translateX(" + x + "px) rotate(" + a + "deg)" }, { transform: "none" }], 1500);
  // Puis toutes les 9 secondes, quand la page est visible : aller-retour jusqu'à l'autre bout
  if (!window.ndaygMinuterie) window.ndaygMinuterie = setInterval(() => {
    if (!document.hidden) rouler((x, a) => [{ transform: "none" }, { transform: "translateX(" + x + "px) rotate(" + a + "deg)", offset: .48 }, { transform: "translateX(" + x + "px) rotate(" + a + "deg)", offset: .52 }, { transform: "none" }], 2600);
  }, 9000);
})();
