# Arc Blanc — Vite + TypeScript

Simulation 3D d’un océan inspirée du modèle de Tessendorf : spectre JONSWAP, distribution directionnelle Donelan-Banner, trois cascades FFT, shaders GLSL et flottabilité d’un bateau.

## Prérequis

- Node.js 18 ou supérieur
- npm

## Installation et lancement

```bash
npm install
npm run dev
```

Vite affiche ensuite l’adresse locale à ouvrir dans le navigateur.

## Scripts

```bash
npm run dev       # serveur de développement
npm run typecheck # vérification TypeScript
npm run build     # vérification TypeScript + compilation de production
npm run preview   # prévisualisation du build
```

## Organisation

```text
src/
├── math/
│   ├── fft.ts             # FFT 1D/2D et indices miroirs
│   ├── interpolation.ts   # interpolation bilinéaire périodique
│   └── random.ts          # générateur déterministe
├── ui/
│   └── controls.ts        # curseurs et callbacks d’interface
├── ArcBlanc.ts            # scène Three.js, caméra et physique du bateau
├── config.ts              # constantes et types
├── shaders.ts              # shaders GLSL de l’eau et du ciel
├── style.css               # styles de l’interface
└── main.ts                 # point d’entrée de l’application
```

## Notes

- Three.js est maintenant installé comme dépendance npm ; aucune balise CDN n’est nécessaire.
- Les paramètres de mer sont centralisés dans `src/config.ts`.
- Le moteur expose `set()` pour modifier les paramètres et `destroy()` pour arrêter l’animation et libérer les ressources WebGL.
