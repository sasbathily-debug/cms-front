/** Mesures de la scène (décor, logo) et du passage vers le site. Les nombres du décor viennent de la démo « Hat logo » de Trove. */
const RATIO = 3072 / 1786;
const FOCUS = 0.7;
const LIGNE_DE_NEIGE = 0.776;
const PLACE_DU_BONNET = 1.45;

/** Où poser le logo pour qu'il tombe sur la neige de la photo, et où se trouve la photo dans le cadre. */
export function mesurerDecor(w: number, h: number) {
  const hauteur = Math.max(h, w / RATIO);
  const largeur = hauteur * RATIO;
  const haut = (h - hauteur) * FOCUS;
  const logoBase = Math.min(0.86, Math.max(0.7, (haut + hauteur * LIGNE_DE_NEIGE) / h));
  return {
    logoBase,
    logoSize: Math.min(0.36, (logoBase - 0.3) / PLACE_DU_BONNET),
    photo: { left: (w - largeur) / 2, top: haut, width: largeur, height: hauteur },
  };
}

/** Position, taille et couleur des guirlandes, en % de la photo. */
export const LUMIERES = [
  [6.4, 7.6, 2.6, 0, 3.4, 0],
  [10.1, 17.9, 2.2, 0, 4.2, 1.1],
  [8.5, 25.8, 2.8, 0, 3.8, 0.4],
  [3.9, 29.3, 2, 1, 4.6, 2.2],
  [10.1, 35.5, 2.4, 0, 3.6, 0.8],
  [12.1, 41.7, 2.2, 0, 4.4, 1.7],
  [3.7, 48.7, 2.4, 0, 4, 0.2],
  [15.6, 50.5, 2, 0, 3.2, 2.6],
  [17.6, 2.2, 2.2, 0, 3.9, 1.4],
  [51, 1.1, 2.2, 0, 4.3, 0.6],
].map(([x, y, taille, rouge, duree, retard]) => ({
  x,
  y,
  taille: `clamp(14px, ${taille}vw, ${taille * 16}px)`,
  couleur: rouge ? 'rgb(255 96 72 / .5)' : 'rgb(255 206 128 / .5)',
  duree: `${duree}s`,
  retard: `${retard}s`,
}));

/** Le rond au repos : distance au bas de l'écran et rayon. */
export const ROND = { bas: 92, rayon: 30 };

/** L'ouverture à l'avancement `p` (0 à 1) : le rond monte vers le centre et s'élargit jusqu'à couvrir l'écran. */
export function ouverture(p: number, w: number, h: number) {
  const doux = p * p * (3 - 2 * p);
  const depart = h - ROND.bas;
  const y = depart + (h / 2 - depart) * doux;
  const rayon = p <= 0 ? 0 : doux * (Math.hypot(w, h) / 2 + 2);
  return { x: w / 2, y, rayon, anneau: Math.max(ROND.rayon, rayon) };
}
