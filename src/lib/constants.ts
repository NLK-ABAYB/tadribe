// User roles
export const USER_ROLES = {
  admin_of: 'Administrateur',
  gestionnaire: 'Gestionnaire',
  commercial: 'Commercial',
  formateur: 'Formateur',
  apprenant: 'Apprenant',
  apprenti: 'Apprenti',
  entreprise: 'Entreprise',
  financeur: 'Financeur',
} as const

export type UserRole = keyof typeof USER_ROLES

// Staff roles (can manage data)
export const STAFF_ROLES: UserRole[] = ['admin_of', 'gestionnaire', 'commercial']

// Pipeline stages
export const PIPELINE_STAGES = {
  prospect: 'Prospect',
  qualification: 'Qualification',
  proposition: 'Proposition',
  negociation: 'Négociation',
  gagne: 'Gagné',
  perdu: 'Perdu',
  abandonne: 'Abandonné',
} as const

// Session statuses
export const SESSION_STATUSES = {
  planifiee: 'Planifiée',
  confirmee: 'Confirmée',
  en_cours: 'En cours',
  terminee: 'Terminée',
  annulee: 'Annulée',
} as const

// Enrollment statuses
export const INSCRIPTION_STATUSES = {
  pre_inscrit: 'Pré-inscrit',
  en_attente_financement: 'En attente financement',
  confirme: 'Confirmé',
  en_formation: 'En formation',
  abandonne: 'Abandonné',
  termine: 'Terminé',
  annule: 'Annulé',
} as const

// Funding types
export const FUNDING_TYPES = {
  cpf: 'CPF',
  opco_plan: 'OPCO Plan',
  opco_apprentissage: 'OPCO Apprentissage',
  opco_pro: 'OPCO Pro A',
  france_travail_aif: 'France Travail AIF',
  france_travail_poei: 'France Travail POEI',
  france_travail_poec: 'France Travail POEC',
  france_travail_afc: 'France Travail AFC',
  france_travail_afpr: 'France Travail AFPR',
  agefiph: 'AGEFIPH',
  fiphfp: 'FIPHFP',
  fne: 'FNE-Formation',
  ptp: 'PTP (ex-CIF)',
  region: 'Région',
  plan_entreprise: 'Plan entreprise',
  autofinancement: 'Autofinancement',
  mixte: 'Financement mixte',
} as const

// Invoice statuses
export const INVOICE_STATUSES = {
  brouillon: 'Brouillon',
  emise: 'Émise',
  envoyee: 'Envoyée',
  payee_partiellement: 'Payée partiellement',
  payee: 'Payée',
  en_retard: 'En retard',
  contentieux: 'Contentieux',
  avoir: 'Avoir',
} as const

// Funding statuses
export const FUNDING_STATUSES = {
  brouillon: 'Brouillon',
  depose: 'Déposé',
  en_instruction: 'En instruction',
  accorde: 'Accordé',
  refuse: 'Refusé',
  annule: 'Annulé',
  realise: 'Réalisé',
  paye: 'Payé',
} as const

// Action categories (Qualiopi)
export const ACTION_CATEGORIES = {
  af: 'Actions de formation',
  bc: 'Bilans de compétences',
  vae: 'VAE',
  cfa: 'Apprentissage (CFA)',
} as const

// Formation modalities
export const FORMATION_MODALITIES = {
  presentiel: 'Présentiel',
  distanciel: 'Distanciel',
  hybride: 'Hybride',
  afest: 'AFEST',
} as const

// Evaluation types
export const EVAL_TYPES = {
  positionnement: 'Positionnement',
  formative: 'Évaluation formative',
  sommative: 'Évaluation sommative',
  satisfaction_chaud: 'Satisfaction à chaud',
  satisfaction_froid: 'Satisfaction à froid',
  satisfaction_entreprise: 'Avis des entreprises',
  satisfaction_financeur: 'Avis des financeurs',
  evaluation_enseignements: 'Évaluation des enseignements',
  insertion_3m: 'Insertion 3 mois',
  insertion_6m: 'Insertion 6 mois',
  insertion_12m: 'Insertion 12 mois',
} as const

// Qualification levels
export const QUALIFICATION_LEVELS = {
  '1': 'Niveau 1 - Sans diplôme',
  '2': 'Niveau 2 - CAP/BEP',
  '3': 'Niveau 3 - CAP/BEP',
  '4': 'Niveau 4 - Bac',
  '5': 'Niveau 5 - Bac+2',
  '6': 'Niveau 6 - Licence/Maîtrise',
  '7': 'Niveau 7 - Master',
  '8': 'Niveau 8 - Doctorat',
} as const

export const COMPLAINT_STATUSES = {
  ouvert: 'Ouverte',
  en_cours: 'En cours',
  resolu: 'Résolue',
  clos: 'Close',
} as const

export const COMPLAINT_SEVERITIES = {
  faible: 'Faible',
  moyenne: 'Moyenne',
  haute: 'Haute',
  critique: 'Critique',
} as const

export const COMPLAINANT_TYPES = {
  beneficiaire: 'Bénéficiaire',
  entreprise: 'Entreprise',
  financeur: 'Financeur',
  formateur: 'Formateur',
  autre: 'Autre',
} as const

export const COMPLAINT_CATEGORIES = {
  pedagogie: 'Pédagogie',
  organisation: 'Organisation',
  administratif: 'Administratif et facturation',
  materiel: 'Locaux et matériel',
  accessibilite: 'Accessibilité',
  autre: 'Autre',
} as const

export const IMPROVEMENT_STATUSES = {
  planifie: 'Planifiée',
  en_cours: 'En cours',
  realise: 'Réalisée',
  abandonne: 'Abandonnée',
} as const

export const IMPROVEMENT_PRIORITIES = {
  basse: 'Basse',
  normale: 'Normale',
  haute: 'Haute',
  urgente: 'Urgente',
} as const

export const INTERACTION_TYPES = {
  appel: 'Appel',
  email: 'Email',
  rdv: 'Rendez-vous',
  note: 'Note',
} as const

export const DOCUMENT_TYPES = {
  convention: 'Convention',
  contrat_formation: 'Contrat de formation',
  devis: 'Devis',
  programme: 'Programme',
  cgv: 'Conditions générales de vente',
  reglement_interieur: 'Règlement intérieur',
  livret_accueil: "Livret d'accueil",
  emargement: "Feuille d'émargement",
  attestation_fin: 'Attestation de fin de formation',
  certificat_realisation: 'Certificat de réalisation',
  facture: 'Facture',
  avoir: 'Avoir',
  cv_formateur: 'CV de formateur',
  diplome: 'Diplôme',
  accord_prise_en_charge: 'Accord de prise en charge',
  bpf: 'Bilan pédagogique et financier',
  contrat_sous_traitance: 'Contrat de sous-traitance',
  charte_qualite: 'Charte qualité',
  autre: 'Autre',
} as const

export const CERTIFICATE_TYPES = {
  realisation: 'Certificat de réalisation',
  attestation: 'Attestation de fin de formation',
} as const

export const RESOURCE_TYPES = {
  support: 'Support de cours',
  exercice: 'Exercice',
  outil: 'Fiche outil',
  video: 'Vidéo',
  autre: 'Autre',
} as const

export const PAYMENT_METHODS = {
  virement: 'Virement',
  cheque: 'Chèque',
  cb: 'Carte bancaire',
  prelevement: 'Prélèvement',
  especes: 'Espèces',
  autre: 'Autre',
} as const

export const WATCH_CATEGORIES = {
  legale: 'Légale et réglementaire',
  metiers: 'Métiers et compétences',
  pedagogique: 'Pédagogique',
  technologique: 'Technologique',
} as const

export const REMINDER_LEVELS = {
  1: 'Première relance',
  2: 'Deuxième relance',
  3: 'Mise en demeure',
} as const

export const REMINDER_CHANNELS = {
  email: 'Email',
  telephone: 'Téléphone',
  courrier: 'Courrier',
} as const

export const ADAPTATION_TYPES = {
  rythme: 'Rythme et horaires',
  contenu: 'Contenu et niveau',
  support: 'Supports pédagogiques',
  materiel: 'Matériel et logiciels',
  accessibilite: 'Accessibilité et handicap',
  accompagnement: 'Accompagnement individuel',
  autre: 'Autre',
} as const

export const STAFF_TRAINING_TYPES = {
  formation: 'Formation',
  handicap: 'Sensibilisation au handicap',
  webinaire: 'Webinaire ou conférence',
  certification: 'Certification',
  echange: 'Échange de pratiques',
  autre: 'Autre',
} as const
