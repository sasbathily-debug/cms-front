import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { enSaison, ouvrirALArrivee } from './holiday-intro.rule';
import { LUMIERES, ROND, mesurerDecor, ouverture } from './holiday-intro.scene';
import type { HatScene } from './hat-scene';

const VUE = 'intro-fetes-vue';
/** Défilement, en pixels, pour traverser toute l'ouverture. */
const COURSE = 700;
/** Passé ce point, on finit le mouvement tout seul. */
const BASCULE = 0.55;
/** En haut de l'accueil, il faut remonter d'autant (en pixels) pour rappeler l'intro. */
const RAPPEL = 70;
/** … et y être resté un instant : l'élan d'un défilement qui arrive en haut ne la rappelle pas. */
const REPOS_EN_HAUT = 500;

@Component({
  selector: 'app-holiday-intro',
  templateUrl: './holiday-intro.html',
  styleUrl: './holiday-intro.css',
  host: {
    '(document:keydown)': 'clavier($event)',
    '(window:wheel)': 'remonterALaMolette($event)',
    '(window:scroll)': 'noterDefilement()',
    '(window:touchstart)': 'poserLeDoigt($event)',
    '(window:touchmove)': 'tirerVersLeBas($event)',
  },
})
export class HolidayIntro {
  private readonly mouvementReduit =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
  protected readonly visible = signal(
    ouvrirALArrivee({
      path: window.location.pathname,
      search: window.location.search,
      now: new Date(),
      dejaVue: sessionStorage.getItem(VUE) !== null,
      mouvementReduit: this.mouvementReduit,
    }),
  );
  protected readonly lumieres = LUMIERES;
  protected readonly rond = ROND;
  protected readonly photo = signal({ left: 0, top: 0, width: 0, height: 0 });

  private readonly cadre = viewChild<ElementRef<HTMLElement>>('cadre');
  private readonly voile = viewChild<ElementRef<HTMLElement>>('voile');
  private readonly decor = viewChild<ElementRef<HTMLElement>>('decor');
  private readonly texte = viewChild<ElementRef<HTMLElement>>('texte');
  private readonly bloc = viewChild<ElementRef<HTMLElement>>('bloc');
  private readonly toile = viewChild<ElementRef<HTMLCanvasElement>>('toile');
  private readonly logo = viewChild<ElementRef<HTMLButtonElement>>('logo');
  private readonly anneau = viewChild<ElementRef<HTMLButtonElement>>('anneau');
  private readonly indice = viewChild<ElementRef<HTMLElement>>('indice');

  private scene: HatScene | null = null;
  private avancement = 0;
  private cible = 0;
  private image = 0;
  private dernier = 0;
  private doigt: number | null = null;
  private minuterie = 0;
  private quitteLeHaut = 0;
  private remontee = 0;
  private derniereMolette = 0;
  private departDoigt: number | null = null;

  private readonly injecteur = inject(Injector);
  /** Chaque ouverture a son numéro : ce qui charge pour une intro déjà fermée est abandonné. */
  private tour = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.arreter());
    this.retenirLaPage();
    afterNextRender(() => void this.lancer());
  }

  private async lancer(): Promise<void> {
    const voile = this.voile()?.nativeElement;
    if (!this.visible() || !voile) return;
    const tour = ++this.tour;
    sessionStorage.setItem(VUE, '1');
    // Rappelée depuis le site, elle part grande ouverte et se referme avec le geste.
    this.peindre(this.avancement);
    // Sur le cadre entier (et pas sur le voile percé) : au-dessus du trou aussi, la page dessous ne bouge pas.
    // `passive: false` : c'est l'intro qui consomme le défilement.
    this.cadre()?.nativeElement.addEventListener('wheel', (e) => this.molette(e), {
      passive: false,
    });
    // Le focus va au cadre, pas au rond : pas de double cercle, et Tab mène au rond.
    this.cadre()?.nativeElement.focus({ preventScroll: true });
    const mesures = mesurerDecor(voile.clientWidth, voile.clientHeight);
    this.photo.set(mesures.photo);
    try {
      const [{ mountHatScene }, tuile, neige] = await Promise.all([
        import('./hat-scene'),
        tuileDuLogo(),
        neigeSansBleu(),
      ]);
      const bloc = this.bloc()?.nativeElement;
      const toile = this.toile()?.nativeElement;
      if (tour !== this.tour || !bloc || !toile) return;
      this.scene = mountHatScene(bloc, toile, this.logo()?.nativeElement ?? null, {
        src: tuile,
        hat: '/fetes/nouvel-an/party-hat.svg',
        logoSize: mesures.logoSize,
        logoBase: mesures.logoBase,
        hatWidth: 0.5,
        hatX: 0.3,
        hatY: 0.03,
        hatRotate: -9,
        hatAnchor: [0.5, 0.95],
        hatTail: false,
        groundSrc: neige,
        // Un peu plus haut que dans la démo : la base du logo cache le reste du leur.
        groundBox: [-0.5, 0.62, 2.55063, 0.64],
        onLand: () => (this.minuterie = window.setTimeout(() => this.scene?.toss(), 3000)),
      });
    } catch {
      this.entrer();
    }
  }

  protected entrer(): void {
    this.viser(1);
  }

  private molette(event: WheelEvent): void {
    event.preventDefault();
    const pas = event.deltaMode === 1 ? event.deltaY * 32 : event.deltaY;
    this.pousser(pas);
  }

  protected toucher(event: TouchEvent): void {
    this.doigt = event.touches[0]?.clientY ?? null;
  }

  protected glisser(event: TouchEvent): void {
    const y = event.touches[0]?.clientY;
    if (this.doigt === null || y === undefined) return;
    this.pousser((this.doigt - y) * 2);
    this.doigt = y;
  }

  protected clavier(event: KeyboardEvent): void {
    if (!this.visible()) return;
    if (event.key === 'Escape') return this.entrer();
    if (['ArrowDown', 'PageDown'].includes(event.key)) this.pousser(COURSE / 3);
    if (['ArrowUp', 'PageUp'].includes(event.key)) this.pousser(-COURSE / 3);
  }

  private pousser(pixels: number): void {
    const cible = Math.min(1, Math.max(0, this.cible + pixels / COURSE));
    // Passé la bascule, dans un sens comme dans l'autre, le mouvement se finit tout seul.
    if (pixels > 0 && cible >= BASCULE) this.viser(1);
    else if (pixels < 0 && cible <= 1 - BASCULE) this.viser(0);
    else this.viser(cible);
  }

  private surLAccueil(): boolean {
    return window.location.pathname === '/';
  }

  /** Peut-on rappeler l'intro depuis cet endroit ? En haut de l'accueil, hors menu, assistant et bandeau. */
  private rappelPossible(cible: EventTarget | null): boolean {
    return (
      !this.visible() &&
      this.surLAccueil() &&
      window.scrollY <= 0 &&
      enSaison({ now: new Date(), mouvementReduit: this.mouvementReduit }) &&
      !(
        cible instanceof Element &&
        cible.closest('[role="dialog"], app-chat-widget, app-mobile-menu, app-cookie-banner')
      )
    );
  }

  protected noterDefilement(): void {
    if (window.scrollY > 0) this.quitteLeHaut = performance.now();
  }

  protected remonterALaMolette(event: WheelEvent): void {
    const maintenant = performance.now();
    if (maintenant - this.derniereMolette > 300) this.remontee = 0;
    this.derniereMolette = maintenant;
    if (event.deltaY >= 0 || event.ctrlKey || !this.rappelPossible(event.target)) return;
    if (maintenant - this.quitteLeHaut < REPOS_EN_HAUT) return;
    this.remontee -= event.deltaY;
    if (this.remontee >= RAPPEL) this.rappeler();
  }

  protected poserLeDoigt(event: TouchEvent): void {
    this.retenirLaPage();
    this.departDoigt =
      event.touches.length === 1 && this.rappelPossible(event.target)
        ? event.touches[0].clientY
        : null;
  }

  protected tirerVersLeBas(event: TouchEvent): void {
    const y = event.touches[0]?.clientY;
    if (this.departDoigt === null || y === undefined || !this.rappelPossible(event.target)) return;
    if (y - this.departDoigt < RAPPEL) return;
    this.departDoigt = null;
    this.rappeler();
  }

  /** Sur l'accueil, pendant la saison : tirer vers le bas rappelle l'intro au lieu de recharger la page. */
  private retenirLaPage(): void {
    const retenir =
      this.surLAccueil() && enSaison({ now: new Date(), mouvementReduit: this.mouvementReduit });
    document.documentElement.style.overscrollBehaviorY = retenir ? 'contain' : '';
  }

  /** L'intro revient comme elle est partie : le trou se referme sur le rond. */
  private rappeler(): void {
    this.remontee = 0;
    this.avancement = this.cible = 1;
    this.visible.set(true);
    afterNextRender(
      () => {
        void this.lancer();
        this.viser(0);
      },
      { injector: this.injecteur },
    );
  }

  private viser(cible: number): void {
    this.cible = cible;
    if (this.image) return;
    this.dernier = performance.now();
    this.image = requestAnimationFrame((t) => this.avancer(t));
  }

  private avancer(maintenant: number): void {
    const dt = Math.min(0.05, Math.max(0, maintenant - this.dernier) / 1000);
    this.dernier = maintenant;
    // Lissage : on rattrape la cible en douceur, quel que soit le rythme de la molette.
    this.avancement += (this.cible - this.avancement) * (1 - Math.exp(-dt * 6));
    if (Math.abs(this.cible - this.avancement) < 0.002) this.avancement = this.cible;
    this.peindre(this.avancement);
    if (this.avancement >= 1 && this.cible >= 1) {
      this.image = 0;
      this.visible.set(false);
      this.arreter();
      return;
    }
    this.image = this.avancement === this.cible ? 0 : requestAnimationFrame((t) => this.avancer(t));
  }

  private peindre(p: number): void {
    const voile = this.voile()?.nativeElement;
    const decor = this.decor()?.nativeElement;
    const anneau = this.anneau()?.nativeElement;
    if (!voile || !decor || !anneau) return;
    const o = ouverture(p, voile.clientWidth, voile.clientHeight);
    const masque = o.rayon
      ? `radial-gradient(circle at ${o.x}px ${o.y}px, transparent ${o.rayon}px, #000 ${o.rayon + 1.5}px)`
      : '';
    voile.style.maskImage = masque;
    voile.style.setProperty('-webkit-mask-image', masque);
    decor.style.transform = `scale(${1 + 0.55 * p * p})`;
    const texte = this.texte()?.nativeElement;
    if (texte) {
      texte.style.opacity = `${Math.max(0, 1 - p * 3)}`;
      texte.style.transform = `translateY(${-40 * p}px)`;
    }
    const indice = this.indice()?.nativeElement;
    if (indice) indice.style.opacity = `${Math.max(0, 1 - p * 6)}`;
    anneau.style.width = anneau.style.height = `${o.anneau * 2}px`;
    anneau.style.left = `${o.x}px`;
    anneau.style.top = `${o.y}px`;
    anneau.style.opacity = `${p < 0.7 ? 1 : Math.max(0, (1 - p) / 0.3)}`;
    anneau.style.setProperty('--point', `${Math.max(0, 1 - p * 8)}`);
  }

  protected lancerLeChapeau(): void {
    window.clearTimeout(this.minuterie);
    this.scene?.toss();
  }

  protected pencher(event: PointerEvent): void {
    if (event.pointerType === 'mouse') this.scene?.tip();
  }

  /** Ferme la scène en cours et remet tout à zéro pour un prochain rappel. */
  private arreter(): void {
    this.tour++;
    window.clearTimeout(this.minuterie);
    cancelAnimationFrame(this.image);
    this.image = 0;
    this.avancement = this.cible = 0;
    this.doigt = null;
    this.scene?.destroy();
    this.scene = null;
  }
}

/** Le logo de l'en-tête en bloc brillant : la silhouette sur son carré orange, en une seule image. */
function tuileDuLogo(): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onerror = reject;
    image.onload = () => {
      // Le fichier porte sur son bord droit un bout des lettres du logo complet : on l'efface.
      const silhouette = document.createElement('canvas');
      silhouette.width = silhouette.height = 512;
      const s = silhouette.getContext('2d');
      const tuile = document.createElement('canvas');
      tuile.width = tuile.height = 512;
      const g = tuile.getContext('2d');
      if (!s || !g) return reject(new Error('canvas indisponible'));
      s.drawImage(image, 0, 0, 512, 512);
      s.clearRect(462, 165, 50, 185);
      const orange =
        getComputedStyle(document.documentElement).getPropertyValue('--color-accent-500').trim() ||
        '#e8772e';
      const bloc = (x: number, y: number, c: number) => {
        g.beginPath();
        g.roundRect(x, y, c, c, 30);
        g.fill();
      };
      g.fillStyle = orange;
      bloc(0, 0, 512);
      const volume = g.createLinearGradient(0, 0, 512, 512);
      volume.addColorStop(0, 'rgb(255 236 200 / .5)');
      volume.addColorStop(0.45, 'rgb(255 255 255 / 0)');
      volume.addColorStop(1, 'rgb(70 12 0 / .5)');
      g.fillStyle = volume;
      bloc(0, 0, 512);
      // La face avant, en retrait, avec son liseré de lumière.
      g.fillStyle = orange;
      bloc(18, 18, 476);
      const reflet = g.createLinearGradient(0, 0, 420, 512);
      reflet.addColorStop(0, 'rgb(255 255 255 / .3)');
      reflet.addColorStop(0.42, 'rgb(255 255 255 / .04)');
      reflet.addColorStop(1, 'rgb(60 10 40 / .3)');
      g.fillStyle = reflet;
      bloc(18, 18, 476);
      g.strokeStyle = 'rgb(255 244 224 / .55)';
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(19.5, 19.5, 473, 473, 29);
      g.stroke();
      g.drawImage(silhouette, 46, 56, 414, 414);
      resolve(tuile.toDataURL('image/png'));
    };
    image.src = '/logo/logo-icon-dark.png';
  });
}

/** La neige de la démo porte des morceaux de leur logo bleu : on retire ces pixels, la neige (lavande) reste. */
function neigeSansBleu(): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onerror = reject;
    image.onload = () => {
      const toile = document.createElement('canvas');
      toile.width = image.naturalWidth;
      toile.height = image.naturalHeight;
      const g = toile.getContext('2d', { willReadFrequently: true });
      if (!g) return reject(new Error('canvas indisponible'));
      g.drawImage(image, 0, 0);
      const pixels = g.getImageData(0, 0, toile.width, toile.height);
      const d = pixels.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 2] > 110 && d[i + 2] > d[i] * 2.2 && d[i + 2] > d[i + 1] * 2) d[i + 3] = 0;
      }
      g.putImageData(pixels, 0, 0);
      resolve(toile.toDataURL('image/png'));
    };
    image.src = '/fetes/scene/neige.webp';
  });
}
