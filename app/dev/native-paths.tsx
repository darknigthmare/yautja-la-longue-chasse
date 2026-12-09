import Link from "next/link";
import type { ReactNode } from "react";
import { resolveDevDestination } from "./destinations";
import styles from "./dev-travel.module.css";

const LOCAL_PATHS = [
  {
    id: "dev-isles-world",
    label: "The Isles · Archipel et Verdant",
    description: "Ouvre l’archipel, la chasse libre ou la chasse inversée dans le vrai mode des Îles.",
  },
  {
    id: "mission-jungle-vey",
    label: "Oseris‑IV · Canopée, dépeçage et trophée",
    description: "Pars en chasse, grimpe par les appuis, utilise l’outil de dépeçage et termine l’extraction avec le trophée.",
  },
  {
    id: "mission-volcano-bad-blood",
    label: "Cinder‑12 · Décors du sanctuaire",
    description: "Suis la chasse volcanique et inspecte les repères de la crête et les accessoires du clan.",
  },
  {
    id: "homeworld-port",
    label: "Homeworld · Atlas et noms locaux",
    description: "Ouvre le voyage régional au port, cherche une région par son nom local et lis le nom et la fonction du village.",
  },
  {
    id: "ship",
    label: "Vaisseau personnel · Carte et services",
    description: "Utilise les salles du vaisseau pour ouvrir la carte stellaire, examiner l’équipement et essayer les réglages.",
  },
  {
    id: "dev-hunter-appearance",
    label: "Personnalisation · Assemblages, archives et apprentissage",
    description: "Compare les silhouettes, dreads, bagues et laser ; ouvre les ensembles documentés, l’inspection du dos et les portraits des tenues d’apprentissage.",
  },
  {
    id: "dev-earth-field",
    label: "Terre · Contrats, instruments et archives",
    description: "Choisis un contrat dans le panneau natif, inspecte ses informations et joue ses gestes avec les volumes de l’essai.",
  },
] as const;

function NativePath({ label, description, children }: { label: string; description: string; children: ReactNode }) {
  return <li>
    <strong>{label}</strong>
    <p>{description}</p>
    {children}
  </li>;
}

export default function NativePaths({ onSelect, disabled = false }: { onSelect: (id: string) => void; disabled?: boolean }) {
  return <details className={styles.nativePaths} data-dev-native-paths>
    <summary>Autres parcours à vérifier</summary>
    <ul>
      {LOCAL_PATHS.map(path => resolveDevDestination(path.id) && <NativePath key={path.id} {...path}>
        <button type="button" disabled={disabled} onClick={() => onSelect(path.id)}>Ouvrir cet essai</button>
      </NativePath>)}
      <NativePath label="Conseil du clan · Console de guerre complète"
        description="Dans ta campagne, rejoins le conseil du vaisseau de clan pour les postes Conduite, Déploiement et Registres. Pour les quatre modes sans archive de campagne, utilise l’essai Guerre des clans du catalogue.">
        <Link href="/" prefetch={false}>Rejoindre le conseil en campagne</Link>
      </NativePath>
      <NativePath label="Campagne · Droits de coque M044 et mémoire M055"
        description="Reprends une campagne qui remplit les prérequis. Vérifie le dossier de coque dans le vaisseau du clan, puis les traces de mémoire dans le chapitre Longue Mémoire.">
        <Link href="/" prefetch={false}>Retour au menu du jeu</Link>
      </NativePath>
      <NativePath label="Voie O6 · Enfance, piste et départ"
        description="Dans la campagne O6, vérifie la cohorte, la piste de Saar, puis les choix du mentor et leur reprise depuis un jalon de cette voie.">
        <Link href="/" prefetch={false}>Ouvrir le menu Campagne</Link>
      </NativePath>
      <NativePath label="Chroniques · Mausolée des Grandes Chasses"
        description="Dans Archives &amp; chroniques, ouvre DLC / Chroniques de chasse pour examiner les trophées et les traces de campagne disponibles.">
        <Link href="/" prefetch={false}>Ouvrir le menu des chroniques</Link>
      </NativePath>

      <NativePath label="Campagne · Skimmer des dunes et Porteur de trophées"
        description="Extrais les mandibules de la Sandmaw pour le Skimmer. Après avoir exposé un trophée à bord, demande au clan de te confier le Porteur ou agrandis la salle pour obtenir le tien.">
        <Link href="/" prefetch={false}>Reprendre une campagne pour les véhicules</Link>
      </NativePath>
      <NativePath label="Campagne · Équipiers de la triade et Brèche"
        description="Recrute l’équipage du vaisseau de clan, équipe ses quartiers et compose la triade au briefing. Pour Brèche, retrouve son habitat à bord et sélectionne-le au chenil.">
        <Link href="/" prefetch={false}>Reprendre une campagne pour les compagnons</Link>
      </NativePath>
      <NativePath label="Campagne · Silex et Rhazor"
        description="Aux Archives à bord, révèle et accepte leur appel, puis rejoue Cinder‑12 pour Silex ou Nivalis‑K pour Rhazor. Termine leurs préparatifs à bord et installe l’habitat avant l’inscription au chenil. Pour Rhazor, choisis une coque personnelle compatible.">
        <Link href="/" prefetch={false}>Reprendre les accords de chasse</Link>
      </NativePath>
      <NativePath label="Langue yautja · Récits du clan et Chronique"
        description="Dans une campagne prête, ouvre les récits du Bad Blood et du Berceau à bord du Clan Ship. Depuis le vaisseau personnel, relis ensuite les seuils d’honneur de la Chronique. Les termes portent leur source.">
        <Link href="/" prefetch={false}>Ouvrir les récits en campagne</Link>
      </NativePath>
      <NativePath label="Badlands · Démo autonome"
        description="Le lecteur public propose les campagnes de Weyland-Yutani et de Dek dans son propre carnet. Pour un chasseur de campagne, utilise le piédestal Badlands du Mausolée au rang Blooded.">
        <a href="/game/dlc/predator-badlands/index.html" data-dev-dlc-badlands>Ouvrir la démo autonome de Badlands</a>
      </NativePath>
      <NativePath label="PREY 1719 · Local et PC"
        description="Les campagnes de Naru, Taabe et du Feral se lancent depuis le piédestal Prey après installation locale, au rang Young Blood. Cette édition locale est préparée avec le jeu PC ou son lancement de développement ; le site public ne contient pas ce lecteur.">
        <p data-dev-dlc-prey-local>Installation locale ou édition PC requise. La démonstration web n’active pas de campagne PREY absente.</p>
      </NativePath>
      <NativePath label="Campagne · Formation et nouveaux HUD"
        description="Depuis le menu Campagne, crée un emplacement, choisis la silhouette et la tenue d’apprentissage, puis joue l’enfance, la formation et la première chasse. Vérifie les portraits et informations de terrain après les changements de scène.">
        <Link href="/" prefetch={false}>Créer ou reprendre la voie d’apprentissage</Link>
      </NativePath>
      <NativePath label="Campagne · Chef de clan, rites et fins de parcours"
        description="Reprends une partie remplissant les prérequis, rencontre le chef et les mentors, puis vérifie les épreuves, les dernières chasses et leurs bilans dans leur progression normale.">
        <Link href="/" prefetch={false}>Reprendre les rencontres et rites de campagne</Link>
      </NativePath>
      <NativePath label="Coopération · Salon et liaison de campagne"
        description="Ouvre les réglages coopératifs dans une vraie campagne pour examiner l’invitation, la liaison et la reprise. L’essai Trio du catalogue permet de jouer les gestes locaux ; une session réseau exige ses propres participants.">
        <Link href="/" prefetch={false}>Rejoindre la coopération en campagne</Link>
      </NativePath>
      <NativePath label="The Pit · Atelier d’animation"
        description="Contrôle les animations et les poses des Masques brisés dans l’atelier. Le menu du jeu donne accès au scénario jouable selon ta progression.">
        <Link href="/pit-lab" prefetch={false}>Ouvrir l’atelier The Pit</Link>
      </NativePath>
    </ul>
  </details>;
}
