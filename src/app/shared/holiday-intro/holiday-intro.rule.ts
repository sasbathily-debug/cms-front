/** La saison s'arrête au début du 7 janvier 2027 : ensuite l'intro disparaît d'elle-même, sans redéployer. */
export const FIN_DES_FETES = new Date(2027, 0, 7);

/** Y a-t-il une intro pour ce visiteur ? Pendant les fêtes seulement, et jamais avec les animations réduites. */
export function enSaison(visite: { now: Date; mouvementReduit: boolean }): boolean {
  return !visite.mouvementReduit && visite.now < FIN_DES_FETES;
}

/** S'ouvre-t-elle toute seule ? À l'arrivée sur l'accueil, une fois par visite ; `?fetes` la rejoue. */
export function ouvrirALArrivee(visite: {
  path: string;
  search: string;
  now: Date;
  dejaVue: boolean;
  mouvementReduit: boolean;
}): boolean {
  if (visite.path !== '/' || !enSaison(visite)) return false;
  return !visite.dejaVue || new URLSearchParams(visite.search).has('fetes');
}
