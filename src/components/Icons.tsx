import React from 'react';

/**
 * Emblème minimaliste de Les Enseignantes Silencieuses :
 * une feuille stylisée et une racine fine inscrites dans un cercle ouvert,
 * évoquant l'écoute, l'ancrage et la sobriété éditoriale.
 */
export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="18" cy="18" r="16" stroke="currentColor" strokeWidth="1.25" opacity="0.85" />
    <path
      d="M18 28V9M18 11C13.5 11.5 10.5 15 11 19.5C15 19.5 18 17 18 11ZM18 15C22 15.2 25 18 24.5 22C21 22 18 19.8 18 15Z"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14.5 27.5C16.2 26 17.4 25.5 18 25.5C18.6 25.5 19.8 26 21.5 27.5"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Planche typographique et botanique pour la rubrique Bibliothèque
 * (remplace élégamment une 7e photographie tout en respectant l'esprit archive).
 */
export const LibraryPlateGraphic: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`relative w-full h-full bg-[#1F3D2B] text-[#FAF7F0] flex flex-col justify-between p-6 overflow-hidden ${className}`}
    role="img"
    aria-label="Planche d’archive de la Bibliothèque vivante"
  >
    <div className="flex items-center justify-between text-[11px] tracking-[0.18em] uppercase text-[#E8DCC4]/80 border-b border-[#E8DCC4]/25 pb-3">
      <span>Fonds documentaire</span>
      <span>Index 06</span>
    </div>

    <div className="my-auto py-4 flex items-center justify-center">
      <svg
        viewBox="0 0 220 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[220px] h-auto text-[#D6B866]"
        aria-hidden="true"
      >
        <rect x="28" y="16" width="164" height="88" stroke="currentColor" strokeWidth="1" opacity="0.5" />
        <rect x="34" y="22" width="152" height="76" stroke="currentColor" strokeWidth="0.75" opacity="0.35" />
        <line x1="110" y1="22" x2="110" y2="98" stroke="currentColor" strokeWidth="0.85" opacity="0.55" />
        <path
          d="M110 82V38M110 44C95 45 86 56 87 68C99 68 110 60 110 44ZM110 53C124 53.5 133 62 132 74C120 74 110 66 110 53Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="50" y1="36" x2="76" y2="36" stroke="#E8DCC4" strokeWidth="0.75" opacity="0.45" />
        <line x1="50" y1="43" x2="72" y2="43" stroke="#E8DCC4" strokeWidth="0.75" opacity="0.3" />
        <line x1="144" y1="76" x2="170" y2="76" stroke="#E8DCC4" strokeWidth="0.75" opacity="0.45" />
        <line x1="148" y1="83" x2="170" y2="83" stroke="#E8DCC4" strokeWidth="0.75" opacity="0.3" />
      </svg>
    </div>

    <div className="flex items-center justify-between text-[11px] text-[#E8DCC4]/80 border-t border-[#E8DCC4]/25 pt-3">
      <span className="font-serif italic text-sm text-[#FAF7F0]">Sources &amp; ouvrages vérifiés</span>
      <span>Catalogue</span>
    </div>
  </div>
);

/**
 * Schéma botanique illustratif simplifié sur les principes d'adaptation du baobab.
 */
export const BaobabAdaptationDiagram: React.FC = () => (
  <svg
    viewBox="0 0 680 310"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-full h-auto"
    role="img"
    aria-label="Schéma illustratif simplifié de l'adaptation hydrique du baobab"
  >
    <rect width="680" height="310" fill="#F2EBD9" />
    {/* Horizon line */}
    <line x1="36" y1="218" x2="644" y2="218" stroke="#6B4A33" strokeWidth="1.2" opacity="0.65" />

    {/* Canopy / dry-season silhouette */}
    <path
      d="M270 112 C230 90 198 76 172 68 M272 108 C245 78 228 52 216 38 M290 100 C286 68 286 44 292 28 M312 100 C322 70 338 46 356 32 M328 112 C360 88 394 74 420 66 M240 82 C220 82 204 86 190 92 M352 80 C374 82 390 88 402 96"
      stroke="#1F3D2B"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    {/* Subtle sparse leaves hint */}
    <ellipse cx="176" cy="65" rx="12" ry="5" fill="#1F3D2B" opacity="0.2" transform="rotate(-18 176 65)" />
    <ellipse cx="416" cy="63" rx="12" ry="5" fill="#1F3D2B" opacity="0.2" transform="rotate(18 416 63)" />
    <ellipse cx="294" cy="28" rx="14" ry="5" fill="#1F3D2B" opacity="0.2" />

    {/* Massive fibrous trunk */}
    <path
      d="M266 108 C256 140 242 178 232 218 L368 218 C356 178 342 140 332 108 Z"
      fill="#6B4A33"
      fillOpacity="0.18"
      stroke="#4F3524"
      strokeWidth="1.8"
    />
    {/* Internal parenchyma water storage pattern */}
    <path
      d="M280 128 C275 155 268 182 262 206 M300 124 L300 206 M320 128 C325 155 332 182 338 206"
      stroke="#1F3D2B"
      strokeWidth="1.2"
      strokeDasharray="4 4"
      opacity="0.7"
    />

    {/* Root network */}
    <path
      d="M250 218 C220 242 175 256 118 262 M268 218 C248 250 220 272 192 284 M298 218 L298 282 M330 218 C350 250 378 272 406 284 M350 218 C382 242 426 256 482 262"
      stroke="#4F3524"
      strokeWidth="1.6"
      strokeLinecap="round"
      opacity="0.85"
    />

    {/* Annotations */}
    <g fontFamily="Plus Jakarta Sans, sans-serif" fontSize="11.5" fill="#1C241E">
      <line x1="422" y1="68" x2="468" y2="68" stroke="#7F631F" strokeWidth="1" />
      <text x="476" y="64" fontWeight="600">Chute saisonnière des feuilles</text>
      <text x="476" y="80" fill="#4A544C" fontSize="10.5">Réduit la perte d’eau en saison sèche</text>

      <line x1="354" y1="158" x2="468" y2="158" stroke="#7F631F" strokeWidth="1" />
      <text x="476" y="154" fontWeight="600">Tissus fibreux du tronc</text>
      <text x="476" y="170" fill="#4A544C" fontSize="10.5">Capacité élevée de rétention d’eau</text>

      <line x1="420" y1="248" x2="468" y2="248" stroke="#7F631F" strokeWidth="1" />
      <text x="476" y="244" fontWeight="600">Réseau racinaire étendu</text>
      <text x="476" y="260" fill="#4A544C" fontSize="10.5">Ancrage et collecte de l’humidité</text>

      <text x="36" y="32" fontSize="10.5" letterSpacing="1.2" fill="#6B4A33" fontWeight="600">
        SCHÉMA ILLUSTRATIF — ADANSONIA DIGITATA
      </text>
    </g>
  </svg>
);

/**
 * Schéma illustratif minimaliste des nervures foliaires.
 */
export const LeafVenationDiagram: React.FC = () => (
  <svg
    viewBox="0 0 680 260"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-full h-auto"
    role="img"
    aria-label="Schéma illustratif des nervures principales et secondaires d'une feuille"
  >
    <rect width="680" height="260" fill="#F2EBD9" />
    {/* Leaf contour */}
    <path
      d="M110 198 C130 92 224 44 358 46 C318 148 232 204 110 198 Z"
      fill="#1F3D2B"
      fillOpacity="0.11"
      stroke="#1F3D2B"
      strokeWidth="1.6"
    />
    {/* Midrib */}
    <path d="M110 198 Q220 132 358 46" stroke="#1F3D2B" strokeWidth="1.8" strokeLinecap="round" />
    {/* Secondary veins */}
    <path
      d="M158 168 Q154 128 176 100 M198 142 Q196 98 222 72 M242 114 Q244 78 274 58 M288 86 Q294 64 316 52 M162 166 Q204 176 232 166 M202 140 Q242 148 274 134 M246 112 Q284 116 312 100"
      stroke="#1F3D2B"
      strokeWidth="1"
      opacity="0.72"
      strokeLinecap="round"
    />
    <circle cx="242" cy="114" r="3" fill="#B8963E" />

    <g fontFamily="Plus Jakarta Sans, sans-serif" fontSize="11.5" fill="#1C241E">
      <line x1="292" y1="78" x2="412" y2="78" stroke="#7F631F" strokeWidth="1" />
      <text x="420" y="74" fontWeight="600">Nervure principale</text>
      <text x="420" y="90" fill="#4A544C" fontSize="10.5">Soutien mécanique et circulation de la sève</text>

      <line x1="290" y1="126" x2="412" y2="126" stroke="#7F631F" strokeWidth="1" />
      <text x="420" y="122" fontWeight="600">Nervures secondaires</text>
      <text x="420" y="138" fill="#4A544C" fontSize="10.5">Distribution vers l’ensemble du limbe</text>

      <line x1="242" y1="176" x2="412" y2="176" stroke="#7F631F" strokeWidth="1" />
      <text x="420" y="172" fontWeight="600">Surface foliaire (limbe)</text>
      <text x="420" y="188" fill="#4A544C" fontSize="10.5">Échanges gazeux et captation de la lumière</text>

      <text x="36" y="30" fontSize="10.5" letterSpacing="1.2" fill="#6B4A33" fontWeight="600">
        OBSERVATION BOTANIQUE — ARCHITECTURE FOLIAIRE
      </text>
    </g>
  </svg>
);
