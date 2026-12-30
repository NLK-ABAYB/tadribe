export interface RegulatoryItem {
  id: string
  title: string
  category: 'reglementation' | 'qualiopi' | 'financement' | 'formation'
  source: string
  /** Day the rule took effect, or the deadline it sets. */
  date?: string
  summary: string
  url: string
  impact: 'info' | 'action' | 'critique'
  tags: string[]
}

/** Update with every review of the items below: the page warns once it is over three months old. */
export const REVIEWED_AT = '2026-12-30'
export const REVIEW_EVERY_DAYS = 92

export const REGULATORY_ITEMS: RegulatoryItem[] = [
  {
    id: 'facture-electronique',
    title: 'Facturation électronique : émission obligatoire pour les PME',
    category: 'reglementation',
    source: 'Ministère de l’Économie',
    date: '2027-09-01',
    summary:
      'Depuis le 1er septembre 2026, les entreprises concernées doivent pouvoir recevoir des factures électroniques par une plateforme agréée. Les PME et micro-entreprises devront aussi les émettre sous cette forme à partir du 1er septembre 2027. Si vos formations sont exonérées de TVA, demandez à votre expert-comptable ce qui s’applique à vous.',
    url: 'https://www.economie.gouv.fr/tout-savoir-sur-la-facturation-electronique-pour-les-entreprises',
    impact: 'action',
    tags: ['Facturation', 'Plateforme agréée', 'TVA'],
  },
  {
    id: 'bpf',
    title: 'Bilan pédagogique et financier (BPF)',
    category: 'reglementation',
    source: 'DREETS',
    date: '2027-05-31',
    summary:
      'À déclarer chaque année sur Mon Activité Formation, en principe entre le 1er avril et le 31 mai, pour l’activité de l’année précédente. Sans BPF, votre déclaration d’activité devient caduque. Vérifiez les dates de la campagne 2027 à son ouverture.',
    url: 'https://centre-val-de-loire.dreets.gouv.fr/Bilan-pedagogique-et-financier-des-organismes-de-formation-teledeclaration',
    impact: 'critique',
    tags: ['BPF', 'DREETS', 'Déclaration annuelle'],
  },
  {
    id: 'qualiopi-2026',
    title: 'Qualiopi : nouveau référentiel à 33 indicateurs',
    category: 'qualiopi',
    source: 'Décret n° 2026-728 du 1er août 2026',
    date: '2026-11-01',
    summary:
      'Les 7 critères restent, un 33e indicateur s’ajoute pour l’apprentissage et une douzaine d’autres sont réécrits. Parmi les thèmes renforcés : calcul transparent des résultats, prévention des violences, suivi des formations à distance, sous-traitance tracée dans les contrats, analyse des risques. Demandez à votre certificateur quelle version s’applique à votre prochain audit.',
    url: 'https://travail-emploi.gouv.fr/referentiel-national-qualite-guide-de-lecture-qualiopi',
    impact: 'critique',
    tags: ['Qualiopi', 'Référentiel', '33 indicateurs', 'Audit'],
  },
  {
    id: 'npec-2026',
    title: 'Apprentissage : nouveaux niveaux de prise en charge',
    category: 'financement',
    source: 'France compétences, décret n° 2026-832 du 29 août 2026',
    date: '2026-09-01',
    summary:
      'De nouveaux montants s’appliquent aux contrats conclus à partir du 1er septembre 2026. Les contrats signés avant gardent leur ancien montant. Vérifiez le montant de chaque certification dans le référentiel de France compétences, mis à jour en cours d’année.',
    url: 'https://www.francecompetences.fr/referentiels-et-bases-de-donnees/',
    impact: 'action',
    tags: ['Apprentissage', 'NPEC', 'OPCO', 'CFA'],
  },
  {
    id: 'loi-fraudes-2026',
    title: 'Loi contre les fraudes sociales et fiscales : volet formation',
    category: 'reglementation',
    source: 'Loi n° 2026-534 du 25 juin 2026',
    date: '2026-06-27',
    summary:
      'Contrôles élargis, y compris sous identité d’emprunt pour les formations à distance, et amendes administratives. Une formation peut être considérée comme non réalisée si le formateur n’a pas les compétences requises. La publication des taux de réussite avant toute inscription est aussi prévue. Plusieurs mesures attendent leurs décrets.',
    url: 'https://www.centre-inffo.fr/site-droit-formation/actualites-droit/publication-de-la-loi-anti-fraudes',
    impact: 'critique',
    tags: ['Contrôle', 'Sanctions', 'Transparence', 'Formateurs'],
  },
  {
    id: 'cpf-examen',
    title: 'CPF : inscription et présentation à l’examen',
    category: 'financement',
    source: 'Loi n° 2026-534 du 25 juin 2026',
    date: '2026-06-27',
    summary:
      'Pour une formation certifiante payée avec le CPF, le stagiaire doit être inscrit à l’examen et s’y présenter, sauf motif légitime. Sinon, il peut devoir rembourser la formation. Une certification déjà obtenue ne peut plus être financée, sauf en langues. Prévenez vos stagiaires dès l’inscription.',
    url: 'https://www.centre-inffo.fr/site-droit-formation/actualites-droit/cpf-nouvelles-conditions-de-mobilisation-des-droits',
    impact: 'action',
    tags: ['CPF', 'Examen', 'Certification'],
  },
  {
    id: 'france-travail-2026',
    title: 'France Travail : conditions de financement AIF et POEI révisées',
    category: 'financement',
    source: 'France Travail',
    date: '2026-06-16',
    summary:
      'Les frais pédagogiques financés par l’AIF n’incluent plus les droits d’inscription, les frais de dossier, l’achat de matériel ni l’inscription aux examens. Votre organisme doit accepter les nouvelles conditions générales pour déposer une demande.',
    url: 'https://www.centre-inffo.fr/site-droit-formation/actualites-droit/conditions-generales-de-financement-de-laif-et-de-la-poei-revisees',
    impact: 'action',
    tags: ['France Travail', 'AIF', 'POEI', 'Kairos'],
  },
  {
    id: 'cpf-participation',
    title: 'CPF : participation du titulaire portée à 150 €',
    category: 'financement',
    source: 'Décret n° 2026-234 du 30 mars 2026',
    date: '2026-04-02',
    summary:
      'Le titulaire paie 150 € par dossier, même si ses droits couvrent tout le prix. En sont exemptés notamment les demandeurs d’emploi et les salariés dont l’employeur cofinance la formation. Le montant peut être revu chaque année.',
    url: 'https://www.moncompteformation.gouv.fr/espace-public/une-participation-financiere-pourquoi-et-comment',
    impact: 'action',
    tags: ['CPF', 'Reste à charge', 'Mon Compte Formation'],
  },
  {
    id: 'cpf-plafonds',
    title: 'CPF : droits plafonnés pour certaines formations',
    category: 'financement',
    source: 'Décret n° 2026-127 du 24 février 2026',
    date: '2026-02-26',
    summary:
      'Le CPF finance au plus 1 500 € pour une certification du Répertoire spécifique (sauf CléA), 1 600 € pour un bilan de compétences et 900 € pour un permis léger. Ce permis est réservé aux demandeurs d’emploi et aux salariés qui ont un cofinancement.',
    url: 'https://www.moncompteformation.gouv.fr/espace-public/pourquoi-mes-droits-cpf-sont-ils-plafonnes',
    impact: 'action',
    tags: ['CPF', 'Répertoire spécifique', 'Bilan de compétences', 'Permis'],
  },
  {
    id: 'handicap',
    title: 'Accueil des personnes handicapées (ind. 26)',
    category: 'qualiopi',
    source: 'Agefiph',
    summary:
      'Votre référent handicap peut demander l’appui gratuit de la Ressource Handicap Formation de l’Agefiph pour adapter un parcours. Une aide financière existe pour les adaptations nécessaires.',
    url: 'https://www.agefiph.fr/services/ressource-handicap-formation',
    impact: 'info',
    tags: ['Handicap', 'Référent', 'Agefiph'],
  },
]
