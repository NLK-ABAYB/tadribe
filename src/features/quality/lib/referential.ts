/**
 * Les 33 indicateurs du référentiel national qualité, d'après le guide de
 * lecture V10 (ministère du Travail, novembre 2026). `statement` et `expected`
 * reprennent le texte officiel : ne pas les reformuler.
 */

export type IndicatorScope = 'commun' | 'certifiant' | 'alternance' | 'entreprise' | 'cfa'

export interface IndicatorReference {
  id: number
  criterion: number
  title: string
  statement: string
  expected: string
  /** Exemples de preuves cités par le guide. */
  proofs: string[]
  scope: IndicatorScope
}

export const SCOPE_LABELS: Record<Exclude<IndicatorScope, 'commun'>, string> = {
  certifiant: 'Formations certifiantes',
  alternance: 'Formations en alternance',
  entreprise: 'Formations avec période en entreprise',
  cfa: 'Apprentissage (CFA)',
}

/** Indicateurs qui admettent une non-conformité mineure. Pour les autres, un respect partiel est déjà une non-conformité majeure. */
const GRADED = new Set([1, 2, 3, 8, 9, 12, 13, 17, 18, 19, 23, 24, 25, 28, 30, 33])
export const isStrict = (id: number) => !GRADED.has(id)

export const REFERENTIAL: IndicatorReference[] = [
  {
    id: 1,
    criterion: 1,
    title: 'Information du public',
    statement:
      'Le prestataire diffuse une information accessible au public, détaillée et vérifiable sur les prestations proposées : prérequis, objectifs, type de reconnaissance de la formation délivrée, durée, modalités pédagogiques et de financements, délais d’accès, tarifs, contacts, méthodes mobilisées et modalités d’évaluation, accessibilité aux personnes en situation de handicap. Sa communication ne comporte aucune mention de nature à induire le public en erreur, notamment sur les conditions d’accès, le contenu, les modalités pédagogiques, le financement des formations, les droits ou l’absence de droits de poursuite d’études conférés par la formation préparée.',
    expected: 'Donner une information accessible, exhaustive sur la prestation, c’est-à-dire sur son contenu et sur l’intégralité des items mentionnés. Cette information doit être à jour.',
    proofs: ['Plaquette, site internet, réseaux sociaux', 'Supports de contractualisation, conditions générales de vente', 'Présentation de la politique d’accessibilité'],
    scope: 'commun',
  },
  {
    id: 2,
    criterion: 1,
    title: 'Indicateurs de résultats',
    statement:
      'Le prestataire diffuse des indicateurs de résultats adaptés à la nature des prestations mises en œuvre et des publics accueillis, en précisant de manière transparente leurs modalités de calcul ou en s’appuyant sur des dispositifs existants.',
    expected: 'Donner une information chiffrée permettant de suivre les résultats de la prestation au regard des objectifs en précisant sa méthode de calcul.',
    proofs: ['Taux de satisfaction, d’abandon, de retour des enquêtes, d’insertion', 'Méthode de calcul publiée avec les taux', 'CFA : renvoi vers InserJeunes'],
    scope: 'commun',
  },
  {
    id: 3,
    criterion: 1,
    title: 'Résultats aux certifications',
    statement:
      'Lorsque le prestataire met en œuvre des prestations conduisant à une certification professionnelle, il informe sur les taux d’obtention des certifications préparées, les possibilités de valider un/ou des blocs de compétences, ainsi que sur les équivalences, passerelles, suites de parcours, en particulier les poursuites d’études et les débouchés.',
    expected: 'Donner au public une information accessible, exhaustive (c’est-à-dire sur l’intégralité des items mentionnés) et actualisée (informations à jour).',
    proofs: ['Taux d’obtention mis en relation avec le taux de présentation à l’examen', 'Taux d’insertion global et dans le métier visé', 'Blocs, équivalences, passerelles et poursuites d’études'],
    scope: 'certifiant',
  },
  {
    id: 4,
    criterion: 2,
    title: 'Analyse du besoin',
    statement: 'Le prestataire analyse le besoin du bénéficiaire en lien avec l’entreprise et/ou le financeur concerné(s).',
    expected: 'Démontrer comment le besoin du bénéficiaire est analysé en fonction de la finalité de la prestation.',
    proofs: ['Grille d’analyse, diagnostic préalable, compte rendu d’entretien', 'Prise en compte du handicap et des besoins de compensation', 'Alternance : analyse faite avant la signature du contrat'],
    scope: 'commun',
  },
  {
    id: 5,
    criterion: 2,
    title: 'Objectifs opérationnels et évaluables',
    statement: 'Le prestataire définit les objectifs opérationnels et évaluables de la prestation.',
    expected: 'Démontrer que les objectifs spécifiques à la prestation ont été définis et peuvent faire l’objet d’une évaluation.',
    proofs: ['Compétences visées, objectifs intermédiaires et finaux', 'Supports de contractualisation', 'Référentiel de la certification'],
    scope: 'commun',
  },
  {
    id: 6,
    criterion: 2,
    title: 'Contenus et modalités de mise en œuvre',
    statement: 'Le prestataire établit les contenus et les modalités de mise en œuvre de la prestation, adaptés aux objectifs définis et aux publics bénéficiaires.',
    expected: 'Démontrer que les contenus et modalités de mise en œuvre des prestations sont adaptés aux objectifs définis en fonction des bénéficiaires.',
    proofs: ['Parcours, déroulés et séquences', 'Modalités pédagogiques, en présence ou à distance', 'Grilles et modalités d’évaluation'],
    scope: 'commun',
  },
  {
    id: 7,
    criterion: 2,
    title: 'Adéquation à la certification',
    statement:
      'Lorsque le prestataire met en œuvre des prestations conduisant à une certification professionnelle, il s’assure de l’adéquation du ou des contenus de la prestation aux exigences de la certification visée, et peut prouver sa capacité à assurer cette certification, y compris en qualité d’organisme habilité.',
    expected: 'Démontrer l’adéquation du contenu aux compétences ciblées et aux épreuves d’évaluation de la certification.',
    proofs: ['Tableau croisé entre le référentiel et le contenu de la formation', 'Habilitation ou convention de partenariat avec le certificateur'],
    scope: 'certifiant',
  },
  {
    id: 8,
    criterion: 2,
    title: 'Positionnement à l’entrée',
    statement: 'Le prestataire détermine les procédures de positionnement et d’évaluation des acquis à l’entrée de la prestation.',
    expected: 'Démontrer l’existence de procédures de positionnement et d’évaluation des acquis à l’entrée de la prestation adaptée aux publics et modalités de formations.',
    proofs: ['Entretien, quiz, mise en situation, autopositionnement', 'À distance : vérification des compétences et outils numériques', 'Prise en compte des diplômes ou de l’expérience'],
    scope: 'commun',
  },
  {
    id: 9,
    criterion: 3,
    title: 'Conditions de déroulement',
    statement: 'Le prestataire informe les publics bénéficiaires des conditions de déroulement de la prestation.',
    expected: 'Les modalités d’accueil et les conditions de déroulement de la prestation sont formalisées et diffusées.',
    proofs: ['Convocation, livret d’accueil, règlement intérieur', 'Noms des référents pédagogiques et administratifs', 'À distance : accès à la plateforme, assistance, durées moyennes'],
    scope: 'commun',
  },
  {
    id: 10,
    criterion: 3,
    title: 'Adaptation de la prestation et suivi',
    statement: 'Le prestataire met en œuvre et adapte la prestation, l’accompagnement et le suivi aux publics bénéficiaires.',
    expected: 'La prestation est adaptée aux situations et profils des bénéficiaires, lorsque l’analyse du besoin en établit la nécessité : contenus (outils et méthodes), accompagnement, suivi (durées, emplois du temps, adaptation des rythmes).',
    proofs: ['Emplois du temps, groupes de niveau, entretiens', 'Livret de suivi pédagogique', 'Plans individuels de compensation du handicap'],
    scope: 'commun',
  },
  {
    id: 11,
    criterion: 3,
    title: 'Atteinte des objectifs',
    statement: 'Le prestataire évalue l’atteinte par les publics bénéficiaires des objectifs de la prestation.',
    expected: 'Démontrer qu’un processus d’évaluation existe, est formalisé et mis en œuvre. Il permet d’apprécier l’atteinte des objectifs.',
    proofs: ['Évaluation des acquis en cours et en fin de prestation', 'Autoévaluation, bilans intermédiaires, livret de compétences', 'Taux de réussite aux certifications'],
    scope: 'commun',
  },
  {
    id: 12,
    criterion: 3,
    title: 'Engagement, abandons et violences',
    statement:
      'Le prestataire décrit et met en œuvre les mesures pour favoriser l’engagement des bénéficiaires et prévenir les ruptures de parcours. Il s’assure de la prévention et du traitement de toute situation de violence, dont les violences sexistes et sexuelles, de harcèlement ou de discrimination dans le cadre de leur formation.',
    expected: 'Démontrer que des mesures formalisées existent et sont mises en œuvre. Cet indicateur s’applique aux formations d’une durée supérieure à 2 jours.',
    proofs: ['Procédure de gestion des abandons et relances des absents', 'Procédure de prévention et de traitement des violences, connue des apprenants et du personnel', 'Référent chargé des signalements et suivi de leurs suites'],
    scope: 'commun',
  },
  {
    id: 13,
    criterion: 3,
    title: 'Coordination avec l’entreprise en alternance',
    statement:
      'Pour les formations en alternance, le prestataire, en lien avec l’entreprise, anticipe avec l’apprenant les missions confiées, à court, moyen et long terme, et assure la coordination et la progressivité des apprentissages réalisés en centre de formation et en entreprise.',
    expected: 'Démontrer que les principes de la pédagogie de l’alternance sont mis en œuvre, grâce à un processus formalisé d’articulation itératif des apprentissages entre le centre de formation et l’entreprise.',
    proofs: ['Carnet de suivi, livret d’apprentissage', 'Comptes rendus d’entretien ou de visite en entreprise', 'Calendrier de l’alternance'],
    scope: 'alternance',
  },
  {
    id: 14,
    criterion: 3,
    title: 'Accompagnement socio-professionnel et citoyenneté',
    statement:
      'Le prestataire met en œuvre un accompagnement socio-professionnel, éducatif et relatif à l’exercice de la citoyenneté. Il dispose d’une procédure de traitement sans délai des situations de rupture liées à des difficultés, violences ou discriminations subies par l’apprenant en formation ou dans l’entreprise d’accueil.',
    expected: 'Démontrer que l’accompagnement de l’apprenant est formalisé et mis en œuvre par la mise en place de projets spécifiques.',
    proofs: ['Projets sportifs, culturels, citoyens', 'Aides financières, liste des intervenants sociaux', 'Procédure de traitement des ruptures liées à des violences ou discriminations'],
    scope: 'cfa',
  },
  {
    id: 15,
    criterion: 3,
    title: 'Droits et devoirs des apprentis',
    statement:
      'Le prestataire informe les apprentis de leurs droits et devoirs en tant qu’apprentis et salariés ainsi que des règles applicables en matière de santé et de sécurité en milieu professionnel, de manière renforcée lorsqu’ils sont mineurs. Il les informe des dispositifs d’accompagnement, de prévention et de signalement des situations de violences, de harcèlement moral ou sexuel, d’agissements sexistes et de discriminations, ainsi que des interlocuteurs susceptibles de les accompagner. Il communique les coordonnées du médiateur de l’apprentissage et veille à signaler les dysfonctionnements à l’inspection du travail.',
    expected: 'Démontrer que les apprentis sont informés des droits et devoirs des salariés/apprentis et sur les règles applicables en matière de santé et de sécurité en milieu professionnel.',
    proofs: ['Règlement intérieur du CFA, livret d’accueil', 'Coordonnées du médiateur de l’apprentissage', 'Fiche de contact de l’inspection du travail'],
    scope: 'cfa',
  },
  {
    id: 16,
    criterion: 3,
    title: 'Présentation à la certification',
    statement:
      'Lorsque le prestataire met en œuvre des formations conduisant à une certification professionnelle, il s’assure que les conditions de présentation des bénéficiaires à la certification respectent les exigences formelles de l’autorité de certification.',
    expected: 'Le prestataire respecte les exigences formelles de l’autorité de certification lorsqu’il présente des candidats à la certification qu’il propose.',
    proofs: ['Preuve d’inscription à la session d’évaluation', 'Règlement et procès-verbaux d’examen', 'Aménagements d’examen pour les personnes en situation de handicap'],
    scope: 'certifiant',
  },
  {
    id: 17,
    criterion: 4,
    title: 'Moyens humains, techniques et locaux',
    statement: 'Le prestataire met à disposition ou s’assure de la mise à disposition des moyens humains et techniques adaptés et d’un environnement approprié (conditions, locaux, équipements, plateaux techniques…).',
    expected: 'Démontrer que les locaux, les équipements, les moyens humains sont en adéquation avec les objectifs de la ou des prestation(s).',
    proofs: ['Bail ou contrat de location, registre public d’accessibilité', 'Document unique d’évaluation des risques professionnels', 'À distance : accès de l’auditeur à l’environnement numérique'],
    scope: 'commun',
  },
  {
    id: 18,
    criterion: 4,
    title: 'Coordination des intervenants',
    statement: 'Le prestataire mobilise et coordonne les différents intervenants internes et/ou externes (pédagogiques, administratifs, logistiques, commerciaux…).',
    expected: 'Le prestataire identifie, selon les fonctions nécessaires aux prestations, les intervenants dont il assure la coordination.',
    proofs: ['Organigramme fonctionnel, fiches de poste', 'Planning des intervenants, liste des référents', 'Comptes rendus de réunions d’équipe'],
    scope: 'commun',
  },
  {
    id: 19,
    criterion: 4,
    title: 'Ressources pédagogiques',
    statement:
      'Le prestataire met à disposition du bénéficiaire des ressources pédagogiques et permet à celui-ci de se les approprier. Lorsque des modules pédagogiques sont réalisés à distance, le prestataire vérifie l’effectivité de leur suivi par les apprenants. Au-delà d’un nombre d’intervenants par formation, fixé par arrêté du ministre chargé de la formation professionnelle, le prestataire dispose d’un référent pédagogique par formation chargé d’assurer la coordination pédagogique entre les intervenants.',
    expected: 'Démontrer que les ressources pédagogiques sont cohérentes avec les objectifs des prestations, sont disponibles et que des dispositions sont mises en place afin de permettre aux bénéficiaires de se les approprier.',
    proofs: ['Supports de cours, vidéos, fiches pratiques', 'À distance : suivi des connexions, relances en cas d’inactivité, assistance', 'Liste des référents pédagogiques par formation'],
    scope: 'commun',
  },
  {
    id: 20,
    criterion: 4,
    title: 'Mobilité, handicap et conseil de perfectionnement',
    statement:
      'Le prestataire dispose d’un personnel dédié à l’appui à la mobilité nationale et internationale, d’un référent handicap et d’un conseil de perfectionnement. Il s’assure de la qualité du pilotage de la formation, de la participation des apprentis, formateurs et entreprises à sa gouvernance. Lorsque la proportion d’heures d’enseignement réalisées par des intervenants permanents est inférieure à un seuil fixé par arrêté du ministre chargé de la formation professionnelle, le prestataire s’assure des modalités renforcées de supervision pédagogique et de contrôle de la qualité des interventions.',
    expected:
      'Le prestataire présente la liste des membres du conseil de perfectionnement et son dernier compte-rendu, les personnes dédiées à la mobilité et leurs actions, le nom, le contact et les actions du référent handicap, et une méthode de supervision renforcée lorsque la proportion d’heures réalisées par des intervenants permanents est inférieure au seuil.',
    proofs: ['Dernier compte rendu du conseil de perfectionnement', 'Nomination du référent handicap', 'Représentation des apprentis, formateurs et entreprises'],
    scope: 'cfa',
  },
  {
    id: 21,
    criterion: 5,
    title: 'Compétences des intervenants',
    statement: 'Le prestataire détermine, mobilise et évalue les compétences des différents intervenants internes et/ou externes, adaptées aux prestations.',
    expected: 'Démontrer que les compétences requises pour réaliser les prestations ont été définies en amont et sont adaptées aux prestations. La maîtrise de ces compétences par les intervenants est vérifiée par le prestataire.',
    proofs: ['CV, formations initiales et continues', 'Entretiens professionnels, échanges de pratiques', 'Sensibilisation à l’accueil du handicap'],
    scope: 'commun',
  },
  {
    id: 22,
    criterion: 5,
    title: 'Développement des compétences des salariés',
    statement: 'Le prestataire entretient et développe les compétences de ses salariés, adaptées aux prestations qu’il délivre.',
    expected: 'Démontrer la mobilisation des différents leviers de formation et de professionnalisation pour l’ensemble de son personnel.',
    proofs: ['Plan de développement des compétences', 'Entretiens professionnels', 'Formations à la pédagogie et aux violences sexistes et sexuelles'],
    scope: 'commun',
  },
  {
    id: 23,
    criterion: 6,
    title: 'Veille légale et réglementaire',
    statement: 'Le prestataire réalise une veille légale et réglementaire sur le champ de la formation professionnelle et en exploite les enseignements.',
    expected: 'Démontrer la mise en place d’une veille légale et réglementaire, sa prise en compte par le prestataire et sa communication en interne.',
    proofs: ['Abonnements, adhésions, conférences', 'Supports et contrats mis à jour', 'Dépôt des comptes au greffe, si applicable (sinon non-conformité majeure)'],
    scope: 'commun',
  },
  {
    id: 24,
    criterion: 6,
    title: 'Veille sur les métiers et compétences',
    statement: 'Le prestataire réalise une veille sur les évolutions des compétences, des métiers et des emplois dans ses secteurs d’intervention et en exploite les enseignements.',
    expected: 'Démontrer la mise en place d’une veille sur les thèmes de l’indicateur et son impact éventuel sur les prestations.',
    proofs: ['Conférences, salons, réseau professionnel', 'Diffusion au personnel', 'Évolutions apportées au contenu des prestations'],
    scope: 'commun',
  },
  {
    id: 25,
    criterion: 6,
    title: 'Veille pédagogique et technologique',
    statement: 'Le prestataire réalise une veille sur les innovations pédagogiques et technologiques permettant une évolution de ses prestations et en exploite les enseignements.',
    expected: 'Démontrer la mise en place d’une veille sur les thèmes de l’indicateur et son impact éventuel sur les prestations.',
    proofs: ['Groupes de réflexion, revues professionnelles', 'Évolutions des modalités ou outils pédagogiques'],
    scope: 'commun',
  },
  {
    id: 26,
    criterion: 6,
    title: 'Réseau handicap',
    statement: 'Le prestataire mobilise les expertises, outils et réseaux nécessaires pour accueillir, accompagner/former ou orienter les publics en situation de handicap.',
    expected:
      'Démontrer l’identification d’un réseau de partenaires/experts/acteurs du champ du handicap, mobilisable par les personnels. Dans le cas d’accueil de personnes en situation de handicap, préciser les modalités de recours à ce réseau et les mesures spécifiques d’accompagnement ou d’orientation mises en œuvre.',
    proofs: ['Liste des partenaires du territoire (Agefiph, Fiphfp, Cap emploi, MDPH)', 'Recours à la Ressource Handicap Formation', 'Compétences à jour du référent handicap'],
    scope: 'commun',
  },
  {
    id: 27,
    criterion: 6,
    title: 'Sous-traitance et portage salarial',
    statement: 'Lorsque le prestataire fait appel à la sous-traitance ou au portage salarial, il s’assure du respect de la conformité au présent référentiel et en assure la traçabilité dans les contrats de sous-traitance.',
    expected: 'Démontrer les dispositions mises en place pour vérifier le respect de la conformité au présent référentiel par le sous-traitant ou le salarié porté.',
    proofs: ['Contrats de sous-traitance', 'Sélection et pilotage des sous-traitants, charte', 'Certification : respect des conditions de l’habilitation'],
    scope: 'commun',
  },
  {
    id: 28,
    criterion: 6,
    title: 'Partenaires et accueil en entreprise',
    statement:
      'Lorsque les prestations dispensées au bénéficiaire comprennent des périodes de formation en situation de travail, le prestataire mobilise son réseau de partenaires socio-économiques pour co-construire l’ingénierie de formation et favoriser l’accueil en entreprise.',
    expected: 'Démontrer l’existence d’un réseau de partenaires socio-économiques mobilisé tout au long de la prestation.',
    proofs: ['Liste des entreprises partenaires, conventions', 'Comités de pilotage, comptes rendus', 'Livret d’alternance'],
    scope: 'entreprise',
  },
  {
    id: 29,
    criterion: 6,
    title: 'Insertion et poursuite d’études',
    statement: 'Le prestataire développe des actions qui concourent à l’insertion professionnelle ou la poursuite d’étude par la voie de l’apprentissage ou par toute autre voie permettant de développer leurs connaissances et leurs compétences.',
    expected: 'Démontrer l’existence d’actions qui concourent à l’insertion professionnelle ou à la poursuite d’études.',
    proofs: ['Ateliers CV, visites d’entreprises, réseau d’anciens', 'Diffusion d’offres d’apprentissage et d’emploi', 'Liens avec France Travail ou les branches'],
    scope: 'cfa',
  },
  {
    id: 30,
    criterion: 7,
    title: 'Recueil des appréciations',
    statement: 'Le prestataire recueille les appréciations des parties prenantes : bénéficiaires, financeurs (le cas échéant), équipes pédagogiques et entreprises concernées.',
    expected: 'Démontrer la sollicitation des appréciations à une fréquence pertinente, incluant des dispositifs de relance et permettant une libre expression.',
    proofs: ['Enquêtes à chaud et à froid (les évaluations des acquis ne comptent pas)', 'Financeurs : au moins une sollicitation par an, ou participation à leurs réunions', 'Comptes rendus de réunions avec les formateurs'],
    scope: 'commun',
  },
  {
    id: 31,
    criterion: 7,
    title: 'Difficultés, réclamations et aléas',
    statement: 'Le prestataire met en œuvre des modalités de traitement des difficultés rencontrées par les parties prenantes, des réclamations exprimées par ces dernières, des aléas survenus en cours de prestation.',
    expected: 'Démontrer la mise en place de modalités de traitement des aléas, difficultés et réclamations.',
    proofs: ['Description de la procédure', 'Accusés de réception et réponses apportées', 'Tableau de suivi des réclamations'],
    scope: 'commun',
  },
  {
    id: 32,
    criterion: 7,
    title: 'Amélioration continue et analyse des risques',
    statement: 'Le prestataire met en œuvre des mesures d’amélioration continue à partir de l’analyse des appréciations et des réclamations, ainsi qu’une analyse des risques sur la qualité des formations délivrées.',
    expected: 'Démontrer la mise en place d’une démarche d’amélioration continue.',
    proofs: ['Plan d’actions suivi, causes d’abandon analysées', 'Audit interne, suivi des heures non réalisées', 'Analyse des risques sur la qualité des formations'],
    scope: 'commun',
  },
  {
    id: 33,
    criterion: 7,
    title: 'Évaluation des enseignements par les apprenants',
    statement:
      'Le prestataire met en place un dispositif d’évaluation des contenus et des enseignements par les apprenants, distinct du recueil général de satisfaction, dont les résultats sont partagés avec les équipes pédagogiques et donnent lieu à la formalisation d’une démarche d’amélioration continue, dont il mesure périodiquement l’efficacité.',
    expected: 'Démontrer la mise en place d’un processus de recueil en continu des évaluations des contenus et enseignement dans une démarche d’amélioration continue.',
    proofs: ['Questionnaire propre aux contenus et enseignements', 'Transmission des résultats aux équipes pédagogiques', 'Plans d’actions et mesure de leur effet'],
    scope: 'cfa',
  },
]
