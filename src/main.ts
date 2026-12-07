import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/jeu.css';
import './styles/lieux.css';
import './styles/ecrans.css';
import './styles/paysage.css';
import './polices/polices.css';
import './styles/habillage/etiquettes.css';
import './styles/habillage/almanach.css';
import './styles/habillage/lettres.css';
import './styles/habillage/hud.css';
import './styles/habillage/outils.css';
import './styles/habillage/sachet.css';
import './styles/habillage/pousse.css';
import './styles/habillage/titre.css';
import { App } from './ui/app';
import { precharger, url } from './ui/assets';
import { exposerCrochets } from './ui/crochets';
import { ecranFin } from './ui/ecrans/fin';
import { ecranJeu } from './ui/ecrans/jeu';
import { ecranTitre } from './ui/ecrans/titre';
import { stockageNavigateur } from './ui/stockage';
import { toast } from './ui/toasts';
import { calqueOuvert, fermerCalque } from './ui/focus';
import { initNatif, isNative } from './native/natif';

async function demarrer(): Promise<void> {
  const racine = document.getElementById('app');
  if (!racine) return;
  const racineStyle = document.documentElement.style;
  racineStyle.setProperty('--tuile-herbe', `url(${url('tuile_herbe')})`);
  racineStyle.setProperty('--tuile-terre', `url(${url('tuile_terre')})`);
  racineStyle.setProperty('--piece', `url(${url('piece')})`);
  racineStyle.setProperty('--tuile-humide', `url(${url('tuile_terre_humide')})`);
  const barre = document.getElementById('chargement-barre');
  const images = await precharger((r) => barre?.style.setProperty('--progres', String(r)));
  // dans l'appli, le journal natif dit si les illustrations se décodent (vérifié sur le simulateur iOS)
  // eslint-disable-next-line no-console -- marqueur lu par le test iOS (e2e/ios.mjs)
  if (isNative()) console.info(`KEVBOCAGE illustrations ${images.decodees}/${images.total}`);
  document.getElementById('chargement')?.classList.add('fini');
  const { stockage, persistant } = stockageNavigateur();
  const app = new App(racine, stockage);
  const prevenir = (): void => toast(app, 'Sauvegarde impossible sur cet appareil : ta partie sera perdue en fermant la page. Exporte-la depuis les réglages.', 'alerte');
  app.surEchecSauvegarde = prevenir;
  app.routeur.titre = ecranTitre;
  app.routeur.jeu = ecranJeu;
  app.routeur.fin = ecranFin;
  exposerCrochets(app);
  app.aller({ ecran: 'titre' });
  // Appli Android : bouton retour (fenêtres comme Échap, puis écran titre), partie enregistrée en arrière-plan.
  initNatif({
    etatRetour: () => ({ fenetre: calqueOuvert(), ecran: app.route.ecran }),
    retour: (a) => {
      if (a === 'fermer') fermerCalque();
      else if (a === 'titre') {
        app.sauver();
        app.aller({ ecran: 'titre' });
      }
    },
    veille: (c) => app.veille(c),
  });
  if (!persistant) prevenir();
  window.setTimeout(() => document.getElementById('chargement')?.remove(), 700);
}

void demarrer();
