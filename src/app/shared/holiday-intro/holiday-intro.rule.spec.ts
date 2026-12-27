import { enSaison, ouvrirALArrivee } from './holiday-intro.rule';

describe('les règles de l’intro', () => {
  const visite = {
    path: '/',
    search: '',
    now: new Date(2026, 11, 27),
    dejaVue: false,
    mouvementReduit: false,
  };

  it('s’ouvre à l’arrivée sur l’accueil pendant les fêtes', () => {
    expect(ouvrirALArrivee(visite)).toBe(true);
  });

  it('ne gêne ni les autres pages, ni une seconde arrivée, ni le mouvement réduit', () => {
    expect(ouvrirALArrivee({ ...visite, path: '/rendez-vous' })).toBe(false);
    expect(ouvrirALArrivee({ ...visite, dejaVue: true })).toBe(false);
    expect(ouvrirALArrivee({ ...visite, dejaVue: true, search: '?fetes' })).toBe(true);
    expect(ouvrirALArrivee({ ...visite, mouvementReduit: true })).toBe(false);
  });

  it('reste jusqu’au 6 janvier au soir, puis disparaît le 7', () => {
    expect(enSaison({ ...visite, now: new Date(2027, 0, 6, 23, 59) })).toBe(true);
    expect(enSaison({ ...visite, now: new Date(2027, 0, 7) })).toBe(false);
    expect(ouvrirALArrivee({ ...visite, search: '?fetes', now: new Date(2027, 0, 7) })).toBe(false);
  });
});
