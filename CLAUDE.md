# CLAUDE.md - Tadribe CRM

## Projet
CRM SaaS multi-tenant pour organismes de formation en France, conforme Qualiopi.

## Stack technique
- **Frontend** : React 19 + TypeScript 6, Vite 8, React Router v7
- **UI** : shadcn/ui + Tailwind CSS 3.4
- **State** : TanStack Query v5 (server), Zustand v5 (client)
- **Forms** : React Hook Form v7 + Zod v3
- **Backend** : Supabase (Auth, PostgreSQL, Storage, Realtime, Edge Functions)
- **Icons** : Lucide React
- **Notifications** : Sonner (toasts)

## Architecture
- Multi-tenant : chaque table a `organization_id`, isolation via RLS
- Feature-based folder structure sous `src/features/`
- 4 helpers RLS (dans le schéma `public`, `SECURITY DEFINER` + `STABLE`) : `public.organization_id()`, `public.user_role()`, `public.is_staff()`, `public.is_admin()`
- Path alias `@/` pointe vers `src/`

## Rôles utilisateurs
| Rôle | Description | Scope |
|------|-------------|-------|
| `admin_of` | Administrateur de l'organisme | Tout voir/modifier dans son org |
| `gestionnaire` | Gestionnaire administratif | Tout voir/modifier sauf paramètres org |
| `commercial` | Responsable commercial | Entreprises, contacts, pipeline, devis |
| `formateur` | Formateur/intervenant | Ses sessions, ses apprenants, émargement |
| `apprenant` / `apprenti` | Stagiaire/apprenti | Son parcours, ses documents, évaluations |
| `entreprise` | Contact entreprise (tuteur, RH) | Ses salariés, factures, suivi |

## Ce qui a été fait

### Phase 1 : Documentation référence (commit ef07c2f)
- 6 documents de référence sur le cadre légal, cycle de vie, Qualiopi (32 indicateurs), financements
- Document compilé : `docs/REFERENCE-CRM-ORGANISMES-FORMATION.md`

### Phase 2 : Architecture (commit 4cf32fd)
- Schéma DB Supabase complet (6 fichiers draft)
- Liste de ~120 fonctionnalités priorisées (P0-P3)
- Architecture composants React (feature-based, ~60 routes)
- Règles RLS complètes pour tous les rôles

### Phase 3 : Migrations Supabase (commit b976203)
- 9 migrations ordonnées (`supabase/migrations/001-009`)
- 14 types ENUM, 30+ tables, 80+ politiques RLS
- Buckets storage (documents, avatars, logos)

### Phase 4 : Code applicatif (en cours)
- [x] Initialisation projet Vite + React 19 + TypeScript 6
- [x] Tailwind CSS + shadcn/ui (button, input, label, card, avatar, dropdown, separator, badge)
- [x] Supabase client + types placeholder (`src/lib/types/database.ts`)
- [x] Module Auth & Rôles
  - AuthProvider (contexte React), useAuth, useRole, useOrganization hooks
  - LoginPage, RegisterPage, ForgotPasswordPage
  - RequireAuth guard (rôles + redirect)
  - Navigation sidebar adaptée au rôle (staff vs formateur)
- [x] Module Clients (entreprises, contacts)
  - CompaniesListPage (recherche, création inline)
  - CompanyDetailPage (fiche, édition, contacts liés)
  - ContactsListPage (table avec rôles signatory/billing/training)
  - CompanyForm + ContactForm (Zod validation, SIRET)
  - Hooks CRUD : useCompanies, useContacts
- [x] Module Sessions de formation
  - SessionsListPage (table avec formation, formateur, lieu, statut)
  - SessionDetailPage (dates, lieu/distanciel, formateur, objectifs, participants)
  - Hook useSession avec relations (formations, trainers, locations)
- [x] Module Pipeline commercial
  - PipelinePage (vue kanban 5 colonnes, déplacement inter-étapes)
  - Hooks CRUD : useOpportunities
- [x] Module Facturation (workflow devis → facture)
  - InvoicesListPage (table avec statuts, montants, paiements)
  - InvoiceDetailPage (workflow visuel, montants, lignes, mentions légales)
  - InvoiceEditPage (création avec lignes, calculs TVA auto)
  - InvoiceForm (lignes dynamiques, totaux temps réel, mentions NDA/TVA)
  - InvoiceWorkflow (stepper visuel: devis → convention → facture → paiement)
  - Hooks CRUD : useInvoices, useInvoiceLines

### Phase 5 : Bloc 1 — Formations, Formateurs, Bénéficiaires, Inscriptions
- [x] Types DB complets (`database.ts`) : Formation, Trainer, Beneficiary, Enrollment, Certification, etc.
- [x] Constants enrichis : ACTION_CATEGORIES, FORMATION_MODALITIES, EVAL_TYPES, QUALIFICATION_LEVELS, FUNDING_STATUSES
- [x] Module Formations (catalogue)
  - FormationsListPage (recherche, filtre catégorie, grille cartes)
  - FormationDetailPage (objectifs ind.1, résultats ind.2, pédagogie ind.6, tarifs)
  - FormationForm (Zod, champs Qualiopi : objectifs, prérequis, accessibilité, CPF)
  - Hooks CRUD : useFormations, useFormation, useCreateFormation, useUpdateFormation, useDeleteFormation
- [x] Module Formateurs
  - TrainersListPage (recherche, cartes avec spécialités, interne/externe)
  - TrainerDetailPage (coordonnées, tarifs, compétences validées ind.21, bio)
  - TrainerForm (identité, spécialités, tarifs, bio)
  - Hooks CRUD : useTrainers, useTrainer, useTrainerCompetencies, useCreateTrainer, useUpdateTrainer
- [x] Module Bénéficiaires
  - BeneficiariesListPage (table avec entreprise, qualification, badges PSH/apprenti/CPF)
  - BeneficiaryDetailPage (coordonnées, situation pro, handicap ind.26 avec RGPD, apprentissage, inscriptions)
  - BeneficiaryForm (identité, entreprise, qualification, handicap conditionnel, apprentissage conditionnel)
  - Hooks CRUD : useBeneficiaries, useBeneficiary, useCreateBeneficiary, useUpdateBeneficiary
- [x] Module Inscriptions
  - EnrollmentsListPage (table avec bénéficiaire, formation, session, statut, filtre statut)
  - EnrollmentDetailPage (workflow stepper 5 étapes, positionnement ind.8, documents ind.9, session info)
  - EnrollmentForm (sélection session + bénéficiaire, statut, type contrat)
  - Hooks CRUD : useEnrollments, useEnrollment, useCreateEnrollment, useUpdateEnrollment
- [x] Routes mises à jour : formations/:id, formateurs/:id, beneficiaires/:id, inscriptions/:id
- [x] Build TypeScript OK

### Phase 6 : Bloc 2 — Documents légaux, Émargement, Certificats, PDF
- [x] @react-pdf/renderer installé pour génération PDF
- [x] Types ajoutés : Certificate, Document (GED)
- [x] Module Émargement (ind. 12)
  - AttendancePage (créneaux par session, présence/absence, signature électronique)
  - SignatureCanvas (composant canvas tactile pour signature)
  - Hooks : useSessionSlots, useAttendances, useEnrollmentAttendances, useMarkAttendance, useSignAttendance, useCreateSessionSlot
  - Bouton "Émargement" ajouté sur SessionDetailPage
- [x] Module Documents
  - ConventionsPage (liste des inscriptions avec entreprise, génération PDF convention)
  - CertificatesPage (certificats de réalisation, génération auto pour inscriptions terminées)
  - Hooks : useCertificates, useCreateCertificate, useDocuments, useCreateDocument
- [x] Templates PDF (react-pdf/renderer)
  - ConventionPDF (convention de formation inter-entreprise, articles L.6353-1/2, mentions légales)
  - CertificatePDF (certificat de réalisation, art. L.6353-1)
  - AttendanceSheetPDF (feuille d'émargement paysage, matin/après-midi, signatures)
- [x] Navigation mise à jour : sections Documents (conventions, certificats) dans la sidebar
- [x] Routes : sessions/:id/emargement, /conventions, /certificats
- [x] Build TypeScript OK

### Phase 7 : Bloc 3 — Financements
- [x] Module Financements complet
  - FundingListPage (table avec KPIs agrégés, filtres type/statut, recherche)
  - FundingDetailPage (workflow stepper 6 étapes, montants, CPF, dates de suivi)
  - FundingForm (tous les types CPF/OPCO/France Travail/AGEFIPH, subrogation, CPF conditionnel)
  - Hooks CRUD : useFundingDossiers, useFundingDossier, useCreateFundingDossier, useUpdateFundingDossier
- [x] Routes : /financements, /financements/:id
- [x] Build TypeScript OK

### Phase 8 : Bloc 4 — Évaluations + Qualiopi
- [x] Module Évaluations
  - EvaluationsListPage (grille cartes, filtre type, recherche, création inline)
  - EvaluationDetailPage (stats réponses/score moyen, questions, table des réponses)
  - Hooks CRUD : useEvaluations, useEvaluation, useEvaluationResponses, useCreateEvaluation, useSubmitResponse
- [x] Module Qualité — Tableau de bord Qualiopi
  - QualiopiDashboardPage (conformité calculée en temps réel sur données CRM)
  - 11 indicateurs couvrant les 7 critères RNQ : information du public (ind.1), résultats (ind.2), conception (ind.6), positionnement (ind.8), documents (ind.9), émargement (ind.12), compétences formateurs (ind.21), accessibilité handicap (ind.26), satisfaction (ind.30), réclamations (ind.31), amélioration continue (ind.32)
  - Statuts conforme/partiel/non conforme avec seuils 80%/40%
- [x] Routes : /evaluations, /evaluations/:id, /qualiopi
- [x] Build TypeScript OK

### Phase 9 : Bloc 5 — Portails externes (apprenant, entreprise)
- [x] PortalLayout (layout responsive avec navbar horizontale, mobile-friendly, déconnexion)
- [x] Portail Apprenant (`/mon-espace`)
  - LearnerDashboardPage (KPIs, formations en cours, liens rapides, table toutes formations)
  - LearnerFormationDetailPage (objectifs, dates, formateur, émargement détaillé)
  - LearnerDocumentsPage (liste documents avec téléchargement)
  - LearnerCertificatesPage (certificats avec téléchargement PDF)
  - LearnerEvaluationsPage (questionnaires à remplir, soumission en ligne)
  - Hooks : useMyBeneficiaryProfile, useMyEnrollments, useMyAttendance, useMyDocuments, useMyCertificates, useMyEvaluations
- [x] Portail Entreprise (`/espace-entreprise`)
  - CompanyDashboardPage (KPIs collaborateurs/formations/factures, formations récentes, factures en attente)
  - CompanyCollaboratorsPage (table salariés avec badges apprenti/salarié)
  - CompanyFormationsPage (table inscriptions avec statuts)
  - CompanyInvoicesPage (résumé HT/payé/dû, table factures)
  - CompanyFundingPage (résumé demandé/accordé, table dossiers)
  - Hooks : useMyCompany, useCompanyBeneficiaries, useCompanyEnrollments, useCompanyInvoices, useCompanyFunding
- [x] Redirections automatiques : apprenants → /mon-espace, entreprises → /espace-entreprise
- [x] Routes protégées par rôle (RequireAuth allowedRoles)
- [x] Build TypeScript OK

### Phase 10 : Bloc 6 — Dashboard KPIs, Veille réglementaire, Paramètres
- [x] Dashboard KPIs temps réel
  - useDashboardStats (agrégation parallèle : entreprises, sessions, inscriptions, factures, formations, formateurs, bénéficiaires, financements)
  - DashboardPage remodelé : 8 cartes KPI cliquables, résumés sessions/inscriptions
  - Liens directs vers chaque module depuis les cartes
- [x] Module Paramètres (/parametres)
  - SettingsPage : informations organisme (SIRET, NDA, contact, Qualiopi), gestion équipe (rôles, activation/désactivation), référents Qualiopi (handicap ind.26, mobilité)
  - Hooks : useOrganizationSettings, useUpdateOrganization, useTeamMembers, useUpdateProfile
  - Édition rôles inline pour admin, toggle activation membres
- [x] Veille réglementaire (/veille)
  - VeilleReglementairePage : base de 10 éléments réglementaires clés (RNQ, Loi Avenir Pro, BPF, CPF, OPCO, RGPD, handicap, sous-traitance, France Travail)
  - Filtres par catégorie (réglementation/qualiopi/financement/formation) et impact (info/action/critique)
  - Recherche texte et tags
- [x] Navigation sidebar mise à jour : "Veille" ajouté dans section Qualité
- [x] Build TypeScript OK

### Phase 11 : Qualité — Code splitting et tests unitaires
- [x] **Code splitting** : `src/routes.tsx` converti en `React.lazy()` pour toutes les pages (auth, admin, portails)
  - Helper `lazyNamed()` pour gérer les exports nommés
  - `<Suspense>` intégré dans `AppLayout` et `PortalLayout` autour de `<Outlet />`
  - `<Suspense>` dédié pour les routes publiques (`/login`, `/register`, `/forgot-password`)
  - Résultat : `index.js` passe de ~2.5 MB à 308 kB (gzip 93 kB), chaque page est un chunk indépendant
  - Le chunk `@react-pdf/renderer` (~1.5 MB) n'est chargé qu'à la visite de `/conventions` ou `/certificats`
- [x] **Vitest** installé (`vitest`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`)
  - `vitest.config.ts` séparé de `vite.config.ts` pour éviter les conflits de types avec `tsc -b`
  - `src/test/setup.ts` : import `@testing-library/jest-dom/vitest`, `cleanup()` après chaque test, polyfills `ResizeObserver` et `matchMedia` pour Radix UI
  - Scripts npm : `test` (run), `test:watch` (watch mode)
- [x] **Tests unitaires** (38 tests, 4 fichiers, 100% verts)
  - `src/lib/utils.test.ts` — helper `cn()` (merge Tailwind + tri)
  - `src/lib/constants.test.ts` — catalogues USER_ROLES, STAFF_ROLES, FUNDING_TYPES, QUALIFICATION_LEVELS, etc.
  - `src/features/invoicing/lib/calculations.test.ts` — `computeInvoiceTotals()` (HT, TVA, TTC, exonération, valeurs nulles, taux négatif) + `formatEuros()`
  - `src/features/quality/pages/VeilleReglementairePage.test.tsx` — rendu, filtrage recherche, état vide, compteurs
- [x] Refactor : extraction de `computeInvoiceTotals` + `formatEuros` dans `src/features/invoicing/lib/calculations.ts` pour rendre la logique de calcul facturation testable hors composant

### Phase 12 : Types Supabase générés + couverture de tests élargie (hooks MSW + composants)
- [x] **Types Supabase générés** : `src/types/supabase.ts` récupéré via `supabase gen types typescript --project-id mcyxxgjnkrmbbqshsykg`
  - `src/lib/types/database.ts` re-exporte désormais `Database` depuis `@/types/supabase` (source canonique)
  - À ce stade de la phase 12, les migrations n'étaient pas encore poussées sur le projet distant ; les hooks continuaient donc à caster via `as unknown as T` en s'appuyant sur les types manuels de `database.ts`. La bascule complète sur les types générés a été réalisée en Phase 13.
- [x] **MSW v2** installé (`msw`) pour intercepter les requêtes PostgREST dans les tests de hooks
  - `src/test/msw-server.ts` : `setupServer()` Node + constantes `SUPABASE_URL` / `SUPABASE_REST`
  - `src/test/setup.ts` : `server.listen({ onUnhandledRequest: 'error' })` + `resetHandlers()` après chaque test + `server.close()` à la fin
  - `src/test/query-client.tsx` : helpers `createTestQueryClient()`, `withQueryClient()`, `renderWithQueryClient()`, `renderHookWithQueryClient()` (retry:false, staleTime:0, gcTime:0)
- [x] **Tests de hooks Supabase avec MSW** (6 fichiers, flux CRUD complet)
  - `src/features/invoicing/hooks/use-invoices.test.ts` — useInvoices (succès+erreur), useInvoice (disabled+fetch par id), useInvoiceLines (filtre invoice_id), useCreateInvoice (insert+erreur 409), useUpdateInvoice (patch par id)
  - `src/features/sessions/hooks/use-sessions.test.ts` — useSessions (relations embed via `select`), useSession (disabled+fetch par id), useCreateSession, useUpdateSession
  - `src/features/commercial/hooks/use-companies.test.ts` — useCompanies (succès+erreur), useCompany (disabled+fetch par id), useCreateCompany, useUpdateCompany, useDeleteCompany (204)
  - `src/features/commercial/hooks/use-contacts.test.ts` — useContacts (sans filtre vs filtre `company_id=eq.xxx`), useCreateContact, useUpdateContact
- [x] **Tests de composants avec hooks mockés** (états : chargement / données / vide / filtre / erreur)
  - `src/features/invoicing/pages/InvoicesListPage.test.tsx` — spinner, état vide, rendu des lignes, filtrage par recherche, état vide après filtre (5 tests)
  - `src/features/sessions/pages/SessionsListPage.test.tsx` — spinner, état vide, rendu avec relations (formation/formateur/lieu/distanciel), filtrage par nom formateur, hint "aucun résultat" (5 tests)
  - `src/features/commercial/pages/CompaniesListPage.test.tsx` — spinner, état vide, cartes avec SIRET/secteur, filtrage, toggle formulaire de création, hint "aucun résultat" (6 tests) — mocks `useAuthContext` + stub `CompanyForm`
- [x] **Résultat : 80 tests verts (11 fichiers)**, build TypeScript OK

### Phase 13 : Bascule complète sur les types Supabase générés (commit 7ee9fde)
- [x] **Migrations SQL appliquées sur le projet Supabase distant** (`npx supabase db push`) — les RLS helpers ont été déplacés du schéma `auth` vers `public` (commit `5a2561d`) pour contourner la restriction de permissions du cloud Supabase
- [x] **Types régénérés** : `src/types/supabase.ts` contient maintenant les 30+ tables réelles (`Database.Tables` n'est plus vide)
- [x] **`createClient<Database>`** activé dans `src/lib/supabase.ts` : chaque appel `.from('table')` est désormais strictement typé
- [x] **`src/lib/types/database.ts`** devient un thin re-export shim :
  - Re-exporte `Database`, `Tables`, `TablesInsert`, `TablesUpdate`, `Enums`, `Json` depuis `@/types/supabase`
  - Expose des aliases lisibles (`Company`, `Session`, `Invoice`, etc.) au-dessus de `Tables<'xxx'>`
  - Plus aucun type écrit à la main
- [x] **17 hooks migrés** — tous les hooks de features utilisent maintenant `Tables<'...'>` / `TablesInsert<'...'>` / `TablesUpdate<'...'>` directement, plus aucun cast `as unknown as T`
- [x] **Nettoyage des colonnes fantômes** détectées par le type checker contre le schéma réel :
  - `CompanyForm` : suppression de `sector`, `size_range`, `convention_collective` → ajout de `siren`, `naf_code`, `workforce_size`, `idcc`
  - `ContactForm` : suppression de `mobile`, `role_in_company`, `is_signatory`, `is_billing_contact`, `is_training_manager` → ajout de `contact_type`, `is_active`
  - `PipelinePage` : `expected_close_date` → `expected_close`
  - Invoicing : `paid_amount` → `amount_paid` (bulk replace sur pages invoicing + portail entreprise)
- [x] **Null-guards systématiques** sur les colonnes nullables du schéma réel :
  - Statuts nullables utilisés comme index de `Record` : ajout de `&& status` (enrollments, funding, sessions, portails)
  - Montants/dates nullables passés à des fonctions non-nullable : `?? 0` ou null-guard (invoicing, portail entreprise)
  - Arrays nullables (`trainer.specialties`, `formation.objectives`) : `(x?.length ?? 0) > 0` ou `x && x.length > 0`
  - `boolean | null` sur `profile.is_active` dans `SettingsPage`
- [x] **`evaluations.questions` est `Json` (et non `Json[]`)** dans le schéma réel :
  - `EvaluationDetailPage`, `EvaluationsListPage` : narrowing via `Array.isArray(evaluation.questions) ? ... : []`
  - `LearnerEvaluationsPage` : bloc JSX enveloppé dans une IIFE pour narrowing local
- [x] **Fixtures de tests mises à jour** pour coller aux `Row` générés :
  - `makeCompany` : passe à `siren`/`naf_code`/`workforce_size`/`idcc`/`is_client`/`is_prospect`
  - `makeContact` : passe à `contact_type`/`is_active`
  - `makeInvoice` : ajout de `payment_schedule: null` (champ requis non-optionnel)
  - `makeInvoiceLine` : ajout de `created_at`
- [x] **Résultat : 80 tests verts, `bun run build` OK sans erreur TypeScript**
- [x] **53 fichiers modifiés, 432 insertions, 946 suppressions** — la dette technique des types manuels est soldée

### Phase 14 : Onboarding + fix auth + couverture tests complète
- [x] **Migration 010** : trigger `handle_new_user()` auto-création profil sur `auth.users` INSERT (organization_id NULL)
- [x] **Migration 011** : RPC `bootstrap_organization` (SECURITY DEFINER) — création atomique organisme + liaison profil + promotion admin_of
- [x] **Migration 012** : policy `profiles_select_self` — corrige le bug RLS `NULL = NULL` qui empêchait l'utilisateur de lire son propre profil quand organization_id est NULL
- [x] **Page d'onboarding** (`/onboarding`) : formulaire RHF+Zod (nom, SIRET 14 chiffres, NDA optionnel, adresse), appelle `bootstrap_organization` RPC
- [x] **Redirect staff sans org** : `AppLayout` redirige vers `/onboarding` si `profile.organization_id` est NULL
- [x] **Guards null-org** : 11 pages avec early-return `if (!profile?.organization_id) return` + hooks élargis à `string | null | undefined`
- [x] **Fix auth flow** : callback `onAuthStateChange` rendu synchrone (`.then()` au lieu de `async/await`) pour ne pas bloquer `signInWithPassword`
- [x] **LoginForm redirect** : `navigate('/')` après sign-in réussi (+ restauration `from` location)
- [x] **Console.log instrumentation** : tags `[auth]`, `[org]`, `[RequireAuth]`, `[AppLayout]`, `[LoginForm]` dans le flux d'auth
- [x] **Tests composants étendus** à tous les modules restants :
  - FormationsListPage (7 tests) — spinner, vide, cartes titre/code/durée/prix, badge CPF, recherche, form, aucun résultat
  - TrainersListPage (7 tests) — spinner, vide, cartes nom/email/TJM/spécialités/interne-externe, recherche nom, recherche spécialité, form, aucun résultat
  - BeneficiariesListPage (7 tests) — spinner, vide, table nom/email/entreprise/qualification/badges PSH+apprenti+CPF, recherche nom, recherche entreprise, form, aucun résultat
  - EnrollmentsListPage (7 tests) — spinner, vide, table bénéficiaire/formation/session/entreprise/statut, recherche nom, recherche formation, form, aucun résultat
  - FundingListPage (7 tests) — spinner, vide, KPIs montants agrégés, table type/bénéficiaire/formation/statut, recherche, form, aucun résultat
  - EvaluationsListPage (7 tests) — spinner, vide, cartes titre/type/formation/questions, badge Inactif, recherche, form inline, aucun résultat
- [x] **Résultat : 122 tests verts (17 fichiers)**, build TypeScript OK

### Phase 15 : Phase 1 roadmap — item 1.4 (audit trail + preuve scellée)
- [x] **Migration 024_audit_log.sql** : table `public.audit_log` (actor, table, record, operation, diff, prev_hash, hash) + trigger générique `public.log_audit()` avec verrou `pg_advisory_xact_lock` par organisation + chaînage SHA-256 via `digest()` (pgcrypto). RPC `public.verify_audit_chain(org)` qui rejoue et renvoie la 1ère rupture (admin_of uniquement).
- [x] Déclencheur appliqué sur 13 tables : enrollments, attendances, invoices, quotes, payments, certificates, evaluations, complaints, improvement_actions, beneficiaries, profiles, conventions. `attendances` a reçu une colonne `organization_id` (dénormalisée depuis `enrollments`, remplie par trigger BEFORE) pour que l'audit soit scopable.
- [x] RLS : lecture seule `admin_of` + `gestionnaire` ; aucune policy d'écriture — seul le trigger SECURITY DEFINER peut insérer.
- [x] **Migration 025_document_seals.sql** : table `public.document_seals` (file_hash SHA-256, verification_token UUID, document_type enum) + RPC publique `public.verify_document_seal(token, submitted_hash)` → `{verdict, document_type, sealed_at}` (anon + authenticated). Multi-sceaux par doc, historique visible.
- [x] **Module Audit** (`src/features/audit/`) :
  - `lib/sha256.ts` : SHA-256 via Web Crypto API (hex, 64 chars)
  - `lib/types.ts` : types locaux (AuditLogRow, DocumentSealRow, VerifyDocumentSealResponse) le temps que `supabase gen types` tourne
  - `hooks/use-audit-log.ts` : useAuditLog (filtres table/op/record/date, pagination) + useVerifyAuditChain
  - `hooks/use-document-seal.ts` : useSealDocument, useLatestDocumentSeal, verifyDocumentSeal (RPC publique)
  - `pages/AuditLogPage.tsx` : table filtrable (admin/gestionnaire), badge chaîne intègre/compromise, diff before/after en expansion, pagination 50
  - `pages/VerifySealPage.tsx` : route publique `/verifier/:token` (hors auth), dropzone PDF → hash côté client → RPC → verdict (match / hash_mismatch / unknown_token)
- [x] **Intégration PDF sealing** : InvoiceDetailPage, QuoteDetailPage, ConventionDetailPage, CertificatesPage calculent SHA-256 + enregistrent un sceau en fire-and-forget sur `handleDownloadPDF`. Un petit bandeau "Dernier sceau SHA-256 émis le… — vérifier l'authenticité" apparaît sur les 3 pages de détail et pointe vers `/verifier/:token`.
- [x] Routes : `/dashboard/audit` (staff admin + gestionnaire) + `/verifier/:token` (publique). Nav sidebar : entrée "Audit trail" dans section Qualité.
- [x] Tests : 5 nouveaux tests unitaires SHA-256 (empty blob, "hello", multi-chunk, binary, inequality). **Résultat : 127 tests verts (18 fichiers)**, build TypeScript OK.
- [x] **Migrations 024 + 025 appliquées** sur le projet Supabase distant (via MCP `apply_migration`).
- [x] **Types régénérés** : `src/types/supabase.ts` inclut `audit_log`, `document_seals`, enum `document_seal_type`, RPCs `verify_audit_chain` et `verify_document_seal`.
- [x] **Hooks audit nettoyés** : `use-document-seal.ts` et `use-audit-log.ts` utilisent désormais `.from('document_seals')` / `.from('audit_log')` strictement typés, plus de `as never`. `src/features/audit/lib/types.ts` ne garde plus que `AuditLogRow` (narrow du `diff` JSON) et `VerifyDocumentSealResponse` (parse du retour RPC).
- [x] **Fix de régénération** : `AttendancePage` passe maintenant explicitement `organization_id` dans `markAttendance` (la colonne devient NOT NULL via 024) ; fixture `TrainersListPage.test.tsx` complétée (`certifications: null`, `siret: null`).

### Ce qui reste à faire (Phase 1 roadmap)
- 1.1 Signature YouSign + émargement QR (3 sem)
- 1.2 Templates email + variables + tracking (2 sem)
- 1.3 Export FEC + connecteur Pennylane (1,5 sem)
- 1.5 Calendrier Google/Outlook + Zoom auto (1,5 sem)
- 1.6 Dashboard "Prêt pour l'audit" + BPF auto (2 sem)

## Décisions techniques

1. **Vite plutôt que Next.js** : SaaS interne, pas besoin de SSR/SEO. Vite est plus simple et rapide.
2. **shadcn/ui** : composants copiés dans le projet (pas de dépendance npm), personnalisables, accessibles.
3. **Feature-based structure** : chaque module a ses pages, composants, hooks. Meilleure isolation.
4. **RLS sur toutes les tables** : sécurité au niveau DB, pas seulement au niveau API.
5. **Enums PostgreSQL** : type safety côté DB, généré en TypeScript via `supabase gen types`.
6. **Multi-tenant par organization_id** : un seul schéma DB, isolation par RLS. Scalable et simple.
7. **Database type** : source canonique générée dans `src/types/supabase.ts` (via `supabase gen types typescript --project-id …`) et re-exportée depuis `src/lib/types/database.ts`, qui sert désormais de thin shim au-dessus des types générés (aliases `Company`, `Session`, `Invoice`, etc. au-dessus de `Tables<'xxx'>`). Le client Supabase utilise `createClient<Database>`, les hooks utilisent `Tables<'...'>` / `TablesInsert<'...'>` / `TablesUpdate<'...'>` directement (plus aucun cast `as unknown as T`). Pour régénérer après une nouvelle migration : `npx supabase db push` puis `supabase gen types typescript --project-id … > src/types/supabase.ts`.
8. **Mentions légales auto** : les mentions NDA et TVA sont pré-remplies depuis les infos de l'organisation.

## Points de vigilance

- **Référentiel Qualiopi** : 33 indicateurs depuis le 1er novembre 2026 (décret n° 2026-728). Les fiches de la page Veille sont dans `quality/lib/regulatory-watch.ts` : les relire tous les trois mois et mettre à jour `REVIEWED_AT`.

- **Ordre des migrations** : respecter les dépendances FK (001 → 009)
- **RLS helper functions** : doivent être `SECURITY DEFINER` + `STABLE` pour performance
- **TVA** : les OF peuvent être exonérés (attestation fiscale). Le champ `tva_exempt` conditionne la facturation.
- **RGPD** : données handicap nécessitent consentement explicite (`disability_consent`)
- **Qualiopi** : 32 indicateurs à mapper sur les fonctionnalités CRM
- **Financement mixte** : un même dossier peut combiner CPF + OPCO + reste à charge
- **Délai de rétractation** : 14 jours pour B2C (particuliers), pas de délai B2B
- **TypeScript 6** : `baseUrl` est deprecated, utiliser `paths` sans `baseUrl` dans tsconfig

## Commandes utiles

```bash
# Dev
npm run dev              # Lancer le serveur de dev Vite (port 5173)

# Supabase
npx supabase start       # Lancer Supabase local (Docker)
npx supabase db reset    # Reset + replay migrations
npx supabase db push     # Appliquer migrations sur instance distante
npx supabase gen types typescript --project-id mcyxxgjnkrmbbqshsykg > src/types/supabase.ts

# Build
npm run build            # TypeScript check + Vite build
npm run lint             # ESLint
```

## Structure des fichiers

```
tadribe/
├── CLAUDE.md
├── .env.example            # Variables Supabase
├── .gitignore
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.ts
├── docs/                   # Documentation référence (6 docs + architecture)
├── supabase/
│   └── migrations/         # 9 fichiers SQL ordonnés (001-009)
└── src/
    ├── main.tsx
    ├── App.tsx             # QueryClient + AuthProvider + RouterProvider
    ├── routes.tsx          # Toutes les routes (public + protected)
    ├── index.css           # Tailwind + CSS variables shadcn
    ├── types/
    │   └── supabase.ts     # Types générés par `supabase gen types` (source canonique)
    ├── lib/
    │   ├── supabase.ts     # Client Supabase (createClient<Database>)
    │   ├── constants.ts    # Labels français pour les enums
    │   ├── utils.ts        # cn() helper
    │   ├── types/
    │   │   └── database.ts # Thin shim : aliases lisibles au-dessus de @/types/supabase
    │   └── hooks/
    │       ├── use-auth.ts
    │       ├── use-role.ts
    │       └── use-organization.ts
    ├── components/
    │   ├── ui/             # shadcn/ui (button, input, card, etc.)
    │   └── layout/
    │       ├── AppLayout.tsx    # Layout admin (sidebar + header)
    │       ├── PortalLayout.tsx # Layout portails (navbar horizontale responsive)
    │       ├── Sidebar.tsx      # Nav adaptée au rôle
    │       └── Header.tsx       # User menu + rôle badge
    └── features/
        ├── auth/            # Login, Register, ForgotPassword, RequireAuth, AuthContext
        ├── dashboard/       # DashboardPage (KPIs par rôle, redirections portails)
        ├── commercial/      # Companies, Contacts, Pipeline (kanban)
        ├── sessions/        # Sessions list + detail (avec relations)
        ├── invoicing/       # Factures, workflow devis→facture, formulaire lignes
        ├── catalogue/       # Formations (liste, détail, CRUD, Qualiopi ind.1/2/6/7)
        ├── trainers/        # Formateurs (profil, compétences ind.21, tarifs)
        ├── beneficiaries/   # Bénéficiaires (fiche, handicap ind.26, apprentissage)
        ├── enrollments/     # Inscriptions (workflow, positionnement ind.8, documents ind.9)
        ├── attendance/      # Émargement (signature canvas, présence ind.12)
        ├── documents/       # Documents légaux (conventions PDF, certificats, GED)
        ├── funding/         # Financements (CPF, OPCO, France Travail, suivi dossiers)
        ├── evaluations/     # Évaluations (questionnaires, satisfaction, insertion)
        ├── quality/         # Tableau de bord Qualiopi (conformité 32 indicateurs)
        ├── portal-learner/  # Portail apprenant (/mon-espace) : parcours, docs, évals
        ├── portal-company/  # Portail entreprise (/espace-entreprise) : collaborateurs, factures
        └── settings/        # Paramètres (organisation, équipe, référents Qualiopi)
```

### Phase 16 : Phase 1 roadmap — item 1.6 (Dashboard "Prêt pour l'audit" + BPF auto)
- [x] **Migration 026_bpf_declarations.sql** : enum `bpf_status` (pending / draft / submitted / archived), table `public.bpf_declarations` (one row per org,year ; UNIQUE sur `(organization_id, year)`), RPC `public.compute_bpf_aggregates(org, year)` SECURITY DEFINER + STABLE qui agrège en live le CA (invoices.issue_date dans l'année + invoice_type='facture'), stagiaires distincts, heures-stagiaires, apprentis, PSH, sessions, ventilation par `formations.category` (af/bc/vae/cfa). RLS : SELECT admin_of + gestionnaire, écritures admin_of uniquement. Appliquée sur le projet distant via MCP.
- [x] **Migration 027_bpf_seal_type.sql** : `ALTER TYPE document_seal_type ADD VALUE 'bpf'` pour que les Cerfa générés passent dans le même pipeline `document_seals` + `verify_document_seal` que les autres PDFs. Appliquée sur le projet distant.
- [x] **Types régénérés** : `src/types/supabase.ts` inclut `bpf_declarations`, enum `bpf_status`, enum `document_seal_type` étendu avec 'bpf', RPC `compute_bpf_aggregates`.
- [x] **Module BPF** (`src/features/bpf/`) :
  - `hooks/use-bpf-declarations.ts` : `useBpfDeclarations`, `useBpfDeclaration(year)`, `useBpfAggregates(orgId, year)` (RPC live), `useUpsertBpfDeclaration`, `useUpdateBpfDeclaration`. Type `BpfAggregates` fidèle au retour RPC.
  - `pages/BPFListPage.tsx` : table des années, badge de statut (à préparer / en cours / déclaré / archivé), CTA "Nouveau BPF {année-1}" (l'année de la déclaration due avant le 31 mai), rappel légal L.6352-11. Accès admin + gestionnaire uniquement.
  - `pages/BPFDetailPage.tsx` : KPIs agrégés (CA HT, stagiaires, heures-stagiaires, sessions, apprentis, PSH, factures), ventilation par type d'action, bilan financier, notes internes éditables. Bouton "Recalculer" + "Générer le Cerfa" (sceau SHA-256 fire-and-forget) + "Marquer déclaré".
  - `templates/BPFCerfaPDF.tsx` : template Cerfa 10443 simplifié (sections A identification, F pédagogique + financier, ventilation par type, disclaimer DGEFP).
- [x] **Composant `Textarea`** ajouté à `src/components/ui/` (shadcn-style) — manquait dans la base.
- [x] **Enrichissement QualiopiDashboardPage** :
  - `lib/scoring.ts` : pure functions testables — `computeIndicators`, `groupByCriterion`, `globalScore` (moyenne pondérée), `simulateToTarget` (classe les indicateurs par gain de points pondéré pour atteindre la cible). 11 indicateurs couvrant les 7 critères RNQ avec `weight` (2-3 pour ind.1/2/8/9/12/21, 1 pour ind.6/31/32) et une liste `actions[]` d'actions concrètes à mener.
  - `hooks/use-qualiopi-metrics.ts` : 7 compteurs parallèles (attendances, PSH, consentements, réclamations, actions d'amélioration) via `select(count: exact, head: true)`.
  - `templates/AuditReportPDF.tsx` : rapport d'audit interne, score global, breakdown par critère, plan d'action prioritaire (top 5 par gain pondéré), disclaimer COFRAC.
  - Page refondue : anneau SVG du score global, verdict "Prêt pour l'audit" / "Audit possible avec réserves" / "Audit non recommandé", tuiles conforme/partiel/non-conforme, simulateur avec slider 50-100%, groupement par critère avec score par critère, plan d'action en bas, bouton "Exporter le rapport d'audit" (PDF `AuditReportPDF`).
- [x] **Routes** : `/dashboard/bpf` (list) et `/dashboard/bpf/:year` (detail) protégées admin + gestionnaire. Entrée "BPF" ajoutée dans la sidebar section Qualité.
- [x] **Tests** : 13 nouveaux tests sur `scoring.ts` (statusOf, computeIndicators, groupByCriterion, globalScore, simulateToTarget) — propriétés : nombre d'indicateurs/critères, poids relatifs, invariants de croissance du simulateur, règles de qualification des formations complètes.
- [x] **Résultat : 140 tests verts (19 fichiers)**, build TypeScript OK.


### Phase 17 : Phase 1 roadmap — item 1.2 (Templates email + variables + tracking)
- [x] **Migration 028_email_templates_tracking.sql** (appliquée via MCP sur le projet distant) :
  - Enum `public.email_event_type` (open / click / bounce / complaint).
  - Table `public.email_templates` : `organization_id`, `document_type` (devis/convention/facture/certificat/convocation/emargement), `name`, `subject`, `body`, `is_default` avec `UNIQUE (organization_id, document_type, name)` + index unique partiel `uq_email_templates_default` pour garantir au plus un défaut par (org, doc_type). `variables_used TEXT[]` rempli côté hook à partir de `extractVariables(subject+body)`.
  - Colonnes de tracking ajoutées à `public.document_emails` : `tracking_id UUID UNIQUE DEFAULT gen_random_uuid()`, `open_count`, `first_opened_at`, `last_opened_at`, `click_count`, `template_id FK email_templates`.
  - Table `public.email_events` : log fin-grained (type, url, ip, user_agent, occurred_at) chaîné par FK à `document_emails`.
  - RPCs `public.track_email_open(tracking, ua, ip)` et `public.track_email_click(tracking, url, ua, ip)` — SECURITY DEFINER, `GRANT EXECUTE TO anon, authenticated` pour permettre à l'endpoint pixel d'écrire sans session utilisateur. Les RPCs no-op silencieusement si le tracking id ne matche aucune ligne (pas d'oracle pour voler des tracking ids).
  - RLS : `email_templates` ouvert aux staff (ALL), `email_events` SELECT staff uniquement, écriture via RPCs SECURITY DEFINER seulement.
- [x] **Types régénérés** : `src/types/supabase.ts` inclut `email_templates`, `email_events`, enum `email_event_type`, les nouvelles colonnes de `document_emails`, RPCs `track_email_open` et `track_email_click`.
- [x] **Moteur de template** (`src/features/email/lib/template.ts`) :
  - `renderTemplate(source, vars, { escape, missingFallback })` — interpolation `{{path.to.var}}` avec résolution de chemin imbriqué, HTML escape par défaut, stringification propre pour `Date` / `number` / `boolean` / `null`.
  - `extractVariables(source)` — renvoie les variables utilisées (dédupliquées, triées).
  - `htmlEscape(input)` — helper public.
  - `VARIABLE_CATALOG` — catalogue des variables disponibles par `document_type` (devis / convention / facture / certificat / convocation / emargement), affiché dans le picker de l'éditeur de templates.
- [x] **Hooks** (`src/features/email/hooks/use-email-templates.ts`) :
  - `useEmailTemplates(documentType?)` : liste filtrable par doc_type, trie default-first.
  - `useDefaultTemplate(documentType)` : lookup du template par défaut.
  - `useCreateEmailTemplate`, `useUpdateEmailTemplate` : auto-calculent `variables_used` via `extractVariables(subject+body)` avant l'insert / update.
  - `useDeleteEmailTemplate`, `useSetDefaultTemplate` (démote l'ancien puis promote le nouveau, le `uq_email_templates_default` fait fail-loud sur double-write concurrent).
- [x] **EmailTemplatesPage** (`/dashboard/parametres/emails`) : liste groupée par doc_type, badge "Par défaut", compteur de variables utilisées, formulaire avec picker de variables cliquable (insert dans le corps au curseur), aperçu live avec données fictives (`PREVIEW_CONTEXT`) pour chaque doc_type, toggle masquer/afficher l'aperçu, marquer comme défaut, supprimer.
- [x] **Edge function `email-track`** (`supabase/functions/email-track/index.ts`) :
  - `GET /email-track?t=<uuid>&k=open` → GIF transparent 1×1 + `track_email_open` RPC.
  - `GET /email-track?t=<uuid>&k=click&u=<url>` → 302 vers l'URL (validée http(s) uniquement, rejet de javascript:/data:) + `track_email_click` RPC.
  - UA + IP (via `x-forwarded-for` / `cf-connecting-ip`) persistés dans `email_events`.
  - Headers no-cache pour éviter que les proxies cachent l'ouverture.
- [x] **Edge function `send-document-email` mise à jour** :
  - Nouveau paramètre `template_id?` + `variables?` : la function charge le template, vérifie son `organization_id` (défense contre tampering cross-org), interpole subject + body côté serveur (pas de confiance au client).
  - Insert dans `document_emails` AVANT l'envoi pour récupérer le `tracking_id` auto-généré, puis :
    - Injecte `<img src=".../email-track?t=&k=open" width="1" height="1" style="display:none" />` à la fin du corps HTML.
    - Réécrit `href="https?://..."` → `href=".../email-track?t=&k=click&u=<encoded>"` (les schémas non http sont préservés).
    - Flip `status: 'failed' + error_message` si Resend rejette, sinon stocke `resend_message_id`.
  - `EMAIL_TRACKING_BASE` secret optionnel (default : `${SUPABASE_URL}/functions/v1/email-track`).
- [x] **Hook `useSendDocumentEmail` nettoyé** : passe à `Tables<'document_emails'>` strict (plus de `as any`), accepte `template_id?` + `variables?` dans `SendDocumentEmailArgs`.
- [x] **SendDocumentEmailDialog mis à jour** : picker de template (sélection auto si un template par défaut existe + `variables` passé par l'appelant), hot-swap du rendu subject/body au changement de template, mention tracking visible pour l'utilisateur. `template_id` et `variables` ne sont passés que si un template est effectivement sélectionné — le fallback "message libre" envoie l'input textuel tel quel.
- [x] **DocumentEmailsHistory** : nouvelle colonne "Suivi" avec icônes Eye (`open_count`) + MousePointerClick (`click_count`), tooltip sur la première ouverture.
- [x] **Routes + nav** : `/dashboard/parametres/emails` + entrée "Templates email" dans la sidebar section Paramètres (icône Mail).
- [x] **Tests** : 17 nouveaux tests sur le moteur de template (htmlEscape, renderTemplate avec chemins imbriqués / escape / fallback / dates / numbers / null-traversal / multi-occurrences, extractVariables, catalog coverage).
- [x] **Résultat : 157 tests verts (20 fichiers)**, build TypeScript OK.

### Phase 18 : Phase 1 roadmap — item 1.1 (émargement QR + socle e-signature)
- [x] **Migration 029_signatures_qr.sql** (appliquée via MCP) :
  - `session_slots.signature_token UUID UNIQUE DEFAULT gen_random_uuid()` + backfill + index.
  - RPC publique `public.claim_slot_signature(token, enrollment, sig_data)` — SECURITY DEFINER, `GRANT TO anon, authenticated`. Vérifie : token valide, slot_date = aujourd'hui (UTC ou Europe/Paris), enrollment appartient à la même session, organization_id cohérent. Upsert dans `attendances` avec `is_present=true, signed_at=now()`. Raise explicite sur chaque violation.
  - RPC publique `public.get_slot_signing_info(token)` — retourne un jsonb composé (slot + session + formation + organization + enrollments avec `already_signed`), évite un round-trip multi-table côté client public.
  - Nouveaux enums `signature_provider` (yousign/docusign/internal) et `signature_status` (draft/pending/in_progress/signed/declined/expired/error).
  - Table `signature_requests` : document_type (convention/devis/contrat/reglement/autre), document_id FK libre, document_hash SHA-256, provider, provider_request_id, status, signatories JSONB, signed_pdf_url, decline_reason. RLS staff-only ALL.
- [x] **Types régénérés** : `signature_requests`, enums `signature_provider` / `signature_status`, `signature_token` sur `session_slots`, RPCs `claim_slot_signature` + `get_slot_signing_info` visibles depuis `@/types/supabase`.
- [x] **Librairie QR** (`qrcode` npm + `src/features/attendance/lib/qr.ts`) :
  - `buildSigningUrl(token, origin?)` — construit l'URL `/emargement/:token` depuis l'origin courant (pas de hard-code — dev/preview/prod partagent le même code).
  - `isValidToken(token)` — sanity check UUID-shaped au niveau route param.
  - 5 tests unitaires.
- [x] **Hooks** (`src/features/attendance/hooks/use-slot-signing.ts`) : `useSlotSigningInfo(token)` (appelle la RPC publique, enabled par `isValidToken`), `useClaimSlotSignature`.
- [x] **Page publique `/emargement/:token`** (`SignSlotPage`) : shell plein écran hors auth, header session (date, créneau, formation, organisme), liste des inscrits (bouton grisé + badge "Signé" si déjà signé), SignatureCanvas pour signer, écran de confirmation "Émargement enregistré". Route ajoutée dans `routes.tsx` via `publicElement()`.
- [x] **Composant `SlotQRCode`** (`src/features/attendance/components/SlotQRCode.tsx`) : canvas rendu par `qrcode` lib, boutons copier-lien + télécharger PNG.
- [x] **AttendancePage mise à jour** : affichage du QR par créneau (140px, pas d'URL) à droite de la liste d'inscrits. Génération de data URL PNG pour chaque slot avant le `pdf()` — passé via `qr_data_url` au template.
- [x] **AttendanceSheetPDF mis à jour** : nouveau champ optionnel `qr_data_url` sur `SlotDay`, QR 54×54 affiché dans l'en-tête de chaque journée — la feuille imprimée embarque son propre QR, scannable depuis une photocopie.
- [x] **Socle e-signature** :
  - `src/features/signatures/hooks/use-signature-requests.ts` : `useSignatureRequestsForDocument`, `useCreateSignatureRequest`, `useUpdateSignatureRequest`.
  - `SignatureRequestPanel` (reusable) : liste des demandes avec badge de statut, formulaire inline multi-signataires (prénom/nom/email), calcul SHA-256 du PDF avant insert pour verrouiller l'exact-bytes, création en statut `draft`.
  - Edge function `request-signature` : receveur du `request_id` + PDF base64, verifie org + rôle staff, dispatche vers l'adapter `yousign` (stub nominal : retourne `provider_not_configured` sans `YOUSIGN_API_KEY`, ou `adapter_not_implemented` avec — point d'extension documenté pour les 3 POSTs YouSign v3). Flip le statut `draft → pending` ou `draft → error` selon.
  - Branché sur `ConventionDetailPage` et `QuoteDetailPage` — panneau "Signature électronique" avec CTA "Faire signer" juste au-dessus de l'historique des emails.
- [x] **Build TypeScript OK, 162 tests verts (21 fichiers)**.


### Phase 19 : Phase 1 roadmap — item 1.3 (Export FEC)
- [x] **Lib FEC pure** (`src/features/accounting/lib/fec.ts`) :
  - `buildFEC(input)` : génère les lignes FEC conformes à l'article A47 A-1 du LPF, 18 colonnes, journaux VE (ventes) + BQ (banque)
  - Comptes utilisés : 411 (Clients), 512 (Banque), 706 (Prestations de services), 445710 (TVA collectée)
  - Chaque facture = 1 ligne débit client + N lignes crédit 706 (une par invoice_line, fallback 1 si pas de lignes) + 1 ligne crédit TVA si tva_amount > 0
  - Chaque règlement = 1 ligne débit 512 + 1 ligne crédit 411
  - Auxiliaire client dérivé du SIREN (411XXXXX), fallback sur le tail du numéro de facture pour les walk-ins
  - Helpers : `fecDate` (YYYYMMDD), `fecAmount` (virgule française, 2 décimales), `fecText` (strip ctrl chars + pipe → middle dot, trim, truncate)
  - `renderFEC(rows)` : header 18 colonnes + CRLF, pipe separator
  - `fecFilename(siret, periodEnd)` : SIREN + FEC + YYYYMMDD .txt (nomenclature DGFiP)
  - `fecTotals(rows)` : total débit/crédit + flag `isBalanced` (tolérance 0,01 €)
  - **25 tests unitaires** couvrant date/amount/text helpers, buildFEC (ventes multi-lignes, VAT exonérée, SIRET-derived aux, walk-in fallback), banque (orphan payment skip, equilibre), renderFEC (18 columns header, CRLF), fecFilename
- [x] **Hook `useFECData`** (`src/features/accounting/hooks/use-fec-data.ts`) :
  - Fetch parallèle invoices (filtré par `issue_date` + status ≠ brouillon) + payments (par `payment_date`) pour la période
  - Fetch des `invoice_lines` scopées sur les invoices en range (IN clause) + des `companies` référencées
  - Casts en Number pour les montants (évite les strings numeric de PostgREST)
- [x] **AccountingPage** (`/dashboard/comptabilite`) :
  - Accès restreint `admin_of` + `gestionnaire`
  - Date range (défaut : année N-1 complète, fenêtre de dépôt DGFiP usuelle)
  - Bouton "Calculer l'aperçu" déclenche le fetch
  - 4 cartes KPI : nb factures / nb règlements / nb écritures FEC / total débit (vert si équilibré, orange sinon)
  - Bandeau warning si journal déséquilibré (débit ≠ crédit)
  - Preview 10 premières écritures (table compacte)
  - Bouton "Exporter le fichier FEC" : génère le texte pipe-delimited et télécharge avec nom DGFiP-compliant
  - Rappel légal en pied de page (article A47 A-1 LPF)
- [x] **Routes + nav** : `/dashboard/comptabilite` protégée staff, entrée "Comptabilité" (icône FileSpreadsheet) ajoutée dans la sidebar section Facturation.
- [x] **Build TypeScript OK, 187 tests verts (22 fichiers)**.


### Phase 20 : Phase 1 roadmap — item 1.5 (partielle, export ICS)
- [x] **Lib ICS pure** (`src/features/calendar/lib/ical.ts`) :
  - `buildICalendar(input)` : VCALENDAR complet avec VTIMEZONE Europe/Paris embarquée (règles CET/CEST), un VEVENT par événement
  - DTSTART/DTEND taggés `TZID=Europe/Paris` — le client résout contre la VTIMEZONE embarquée, pas de dépendance sur la TZ locale du client
  - Helpers : `icsEscape` (RFC 5545 §3.3.11 : backslash en premier puis `;`, `,`, newlines), `fold` (ligne > 75 octets → découpe avec CRLF + espace de continuation §3.1), `toLocalDateTime`, `toUTCDateTime` (DTSTAMP/LAST-MODIFIED en UTC)
  - URL visio ajoutée en propriété `URL:` + répliquée dans `DESCRIPTION:`
  - CRLF partout (fin de fichier incluse), pas de bare LF, PRODID `-//Tadribe//CRM//FR`
  - `icsFilename(base)` : normalize NFKD + strip non-ASCII (diacritiques → ascii), remplace non-word par `_`, trim, max 80 chars, fallback "calendrier"
  - **25 tests unitaires** couvrant escape ordre backslash-first, folding non-double-espace, round-trip caractères préservés, TZID tagging, VEVENT counting, escape de `,`/`;` dans SUMMARY+LOCATION, URL in DESCRIPTION, suppression propre des champs vides, CRLF end-to-end, folding d'un SUMMARY long, DTSTAMP UTC, PRODID
- [x] **SessionDetailPage** : bouton "Télécharger .ics" (icône CalendarPlus) à côté du bouton Émargement
  - Hydrate `session_slots` via `useSessionSlots(id)`, construit un VEVENT par créneau avec `slot.start_time`/`slot.end_time` (fallback 09:00-17:00)
  - Fallback : si aucun slot n'existe, un seul VEVENT couvre la session complète start_date → end_date
  - Location : `'Distanciel'` si `is_remote`, sinon `locations.name` ou `locations.address` (narrowed via typeof string)
  - URL visio : `remote_url` passé en propriété `URL` + dans la description (uniquement en distanciel)
  - Description composite : titre formation + nom formateur + code session
  - UID stable : `slot-${slot.id}@tadribe` ou `session-${id}@tadribe` — re-téléchargement = replace, pas duplicate
  - Blob `text/calendar;charset=utf-8` + téléchargement avec `icsFilename(session.code ?? formation)`
- [x] **Build TypeScript OK, 212 tests verts (23 fichiers)**.

### Phase 21 : Refonte design (landing + CRM)
- [x] **Direction** : chaleureux et humain. Crème, vert profond (`primary`), orange (`apricot`, toujours avec texte foncé : le blanc n'y est pas lisible). `accent` = surface de survol pâle, ne pas y mettre une couleur vive.
- [x] **Polices auto-hébergées** via `@fontsource-variable` : Bricolage Grotesque (`font-display`, titres) et Figtree (texte). Aucun appel à Google Fonts.
- [x] **Marque** (`src/components/brand/`) : `BrandMark`, `PersonAvatar`, `PeopleGroup` (illustrations SVG).
- [x] **Navigation** : sidebar claire, menu mobile (`MobileNav`), `findActiveHref()` partagé entre CRM et portails.
- [x] **Dashboard** : prochaines sessions, liste « À traiter » cliquable, facturation et financements.
- [x] **Landing** : témoignages fictifs supprimés, promesses alignées sur l'existant (11 indicateurs suivis, pas 32).
- [x] Pages d'authentification unifiées (`AuthShell`), tableaux, formulaires et en-têtes adaptés au mobile.

### Phase 22 : Corrections facturation et audit
- [x] **FEC** : règlements de factures émises hors période, avoirs passés en sens inverse, lecture paginée (Supabase plafonne chaque réponse).
- [x] **Migration 030** : RPC `create_invoice_with_lines(p_invoice, p_lines)` (SECURITY INVOKER), facture + lignes en une transaction, totaux calculés en base. `useCreateInvoice` passe par elle, depuis le formulaire et la conversion de devis.
- [x] **Migration 031** : le trigger d'audit (024) bloquait toute écriture sur 13 tables. pgcrypto est dans le schéma `extensions` : toute fonction qui utilise `digest()` doit avoir `SET search_path = public, extensions`.
- Les tests MSW ne voient pas les erreurs SQL : après une migration, tester les écritures sur la base dans un bloc `DO` terminé par `RAISE EXCEPTION` (rien n'est conservé).

### Phase 23 : Fonctions P0 manquantes et sécurité
- [x] **Registres qualité** : `/dashboard/reclamations` (ind. 31) et `/dashboard/ameliorations` (ind. 32), liés entre eux. Références `REC-AAAA-NNN` / `AME-AAAA-NNN` uniques par organisme. Logique pure dans `src/features/quality/lib/registers.ts`.
- [x] **Satisfaction (ind. 30)** : migration 033. Questions préremplies par trigger, enquête à chaud créée quand une session passe à `terminee`, page publique anonyme `/satisfaction/:token` (nombre de réponses limité au nombre d'inscrits). Les notes se calculent depuis `answers` (`src/features/evaluations/lib/survey.ts`), toujours ramenées sur 5 ; ne pas se fier à `score`.
- [x] **Planning** `/dashboard/planning`, **lieux** `/dashboard/lieux`, **historique des échanges** sur la fiche entreprise.
- [x] **Profil** (CRM et portails), **`/reset-password`**, **cloche** (`NotificationBell`, mêmes alertes que « À traiter » : pas d'état lu/non lu, voir phase 41).
- [x] **Avoirs** : montants stockés en positif. Utiliser `amountDue()` et `signed()` (`invoicing/lib/calculations.ts`) pour tout total.
- [x] **Migration 032** : dans une fonction SECURITY DEFINER, écrire `IF (condition) IS NOT TRUE THEN RAISE`. Avec `<>` ou `NOT`, un visiteur anonyme donne NULL et passe. Ajouter `REVOKE ... FROM PUBLIC, anon` si la fonction n'est pas publique.
- [x] **Migration 034** : trigger `protect_profile_privileges`. Rôle, organisme et rattachements d'un profil ne sont pas modifiables par son titulaire.
- Fonctions Supabase déployées depuis le dépôt : `invite-user`, `send-document-email`, `email-track` (`verify_jwt = false`, elles contrôlent elles-mêmes l’accès). `request-signature` : voir phase 31.

### Phase 24 : P0 du cahier des charges terminés
- [x] **GED** (migration 035) : `/dashboard/documents` et `DocumentsCard` sur les fiches session, inscription, bénéficiaire, entreprise, formateur et financement. `documents.file_url` contient le **chemin** dans le bucket privé `documents`, jamais une URL : passer par `downloadDocument()`. Un fichier est lisible par ceux qui peuvent lire sa ligne dans `documents`. Suppression réservée à l'administrateur.
- [x] **Programme détaillé** (ind. 6) : `formations.program_content` = `[{ title, duration_hours, content }]`, lu avec `readProgram()`. L'ancienne version est archivée par trigger dans `formation_versions`. Export PDF.
- [x] **Analyse des besoins** (ind. 4) : table `needs_analyses`, une par inscription, lisible par l'équipe et le formateur, pas par l'entreprise.
- [x] **Assiduité** : synthèse par session, création des créneaux de la session, feuille PDF avec présences et signatures réelles.
- [x] **Paiements** `/dashboard/paiements`, **référents Qualiopi** modifiables, **lien de connexion par email**.
- [x] **Invitation de collaborateurs et de formateurs** (administrateur uniquement) : passe par `invite-user`.
- [x] **Migration 036** : `is_active = false` retire réellement les accès (les fonctions RLS ignorent les profils inactifs). `opcos` et `certifications`, communs à tous les organismes, ne se modifient que par migration.
- `fetchAll()` (`src/lib/fetch-all.ts`) pour toute lecture qui peut dépasser 1000 lignes.

### Phase 25 : P1 qualité et relances
- [x] **Migration 037** : terminer une session crée aussi l'enquête à froid, prévue 3 mois après (envoi du lien à la main, alerte « À traiter » à échéance). `documents.subcontractor_id`, table `subcontractor_evaluations` (un trigger recopie la dernière note sur `subcontractors`).
- [x] **Sous-traitants** `/dashboard/sous-traitants` (ind. 27) : « en règle » = charte, contrat en cours et évaluation (`missingItems()`).
- [x] **Journal de veille** sur `/dashboard/veille` (ind. 23 à 25), **revues qualité** `/dashboard/revues` dont chaque décision peut devenir une action d'amélioration (`source_type = 'revue'`).
- [x] **Relances de factures** : `RemindersCard` sur la facture, 3 niveaux, textes dans `invoicing/lib/reminders.ts`. L'indemnité de 40 € n'est citée que pour une entreprise.
- [x] Tableau Qualiopi : 15 indicateurs suivis. Une facture est « en retard » d'après son échéance et son solde, jamais d'après son statut (rien ne pose `en_retard`).

### Phase 26 : P1 parcours, équipe et données
- [x] **Migration 038** : les adaptations individuelles ne sont lisibles que par l'équipe et le formateur de la session. Pour changer une règle RLS, préférer `ALTER POLICY` à `DROP` + `CREATE` (un `DROP` ou un `DELETE` déclenche une confirmation Supabase).
- [x] **Adaptations** (ind. 10) sur la fiche inscription, **compétences** modifiables sur la fiche formateur (ind. 21), page `/dashboard/equipe` (ind. 22) : formations de l'équipe (administrateur et gestionnaire), entretiens (administrateur et personne concernée), formateurs validés par formation.
- [x] **Import/export CSV** des entreprises et contacts : lecture dans `src/lib/csv.ts`, règles et doublons dans `commercial/lib/csv-import.ts`. Un import passe en un seul insert.
- [x] **Duplication** d'une formation (`copyFormation()`) et d'une session avec ses créneaux. Alerte CV de formateur de plus d'un an.
- [x] Tableau Qualiopi : 17 indicateurs suivis. Le 22 est masqué au commercial, qui ne voit pas les formations de ses collègues.

### Phase 27 : P1 liste d'attente, statistiques et quiz
- [x] **Migration 039** : `session_waitlist` (table à part, pour ne pas fausser émargement, enquêtes et BPF), RPC `enroll_from_waitlist`. `WaitlistCard` sur la fiche session, alerte quand une place se libère.
- [x] **Quiz** (ind. 8 et 11) : question `type: 'choice'`, réponse = index de l'option. Le corrigé est dans `evaluation_answer_keys`, jamais dans `evaluations.questions` que les apprenants lisent. La note sur 100 est calculée par trigger. Questions et corrigé s'enregistrent par la RPC `save_quiz`, refusée après la première réponse.
- [x] **Statistiques** `/dashboard/statistiques` : CA HT par mois, formation, client et financeur ; prévisionnel et conversion ; satisfaction par formation et formateur. Calculs dans `statistics/lib/statistics.ts`.
- [x] Tableau Qualiopi : 18 indicateurs suivis (ajout du 11). Le nombre est aussi écrit sur la landing.

### Phase 28 : P1 certifications, absences et financements
- [x] **Champs vides** : PostgreSQL refuse `''` pour une date ou un identifiant. Tout formulaire passe par `emptyToNull()` et `optionalNumber` (`src/lib/form.ts`) ; `z.coerce.number()` seul transforme un champ vide en 0.
- [x] **Migration 040** : `certifications.organization_id` (NULL = référentiel commun, modifiable par migration seulement), table `absence_reminders`.
- [x] **Certifications** `/dashboard/certifications` (ind. 7) : blocs et compétences saisis par l'organisme. `CertificationCard` relie chaque compétence aux modules du programme dans `formations.certification_mapping` (clé `skillKey()`, valeur = titres de modules : renommer un module défait le lien).
- [x] **Absences** `/dashboard/absences` : relances à J+1, J+3 et J+7 faites à la main et enregistrées, signalement au financeur. Une absence est clôturée quand `absence_reason` est rempli, justifiée ou non.
- [x] **Financements** : dossiers à déposer sous 14 jours (`toFile()`, à défaut de date limite : début de session), reste à recevoir et délai de réponse par financeur.
- [x] Tableau Qualiopi : 19 indicateurs suivis (ajout du 7).

### Phase 29 : P1 attestations, ressources et disponibilités
- [x] **Migration 041** : un certificat n'est plus lisible par tout l'organisme, seulement par l'équipe, le formateur de la session et le stagiaire (l'entreprise ne lit que les certificats de réalisation).
- [x] **Attestation de fin de formation** (ind. 11) sur `/dashboard/certificats` : objectifs atteints ou non, résultat des quiz repris, heures calculées d'après l'émargement. PDF par `certificateBlob()` (import dynamique), aussi téléchargeable par l'apprenant. `pdf_url` n'est pas utilisé.
- [x] **Ressources pédagogiques** `/dashboard/ressources` (ind. 19) : fichier (bucket `documents`) ou lien. `is_public` = partagée avec les apprenants de la formation. `ResourcesCard` sur la fiche formation et dans l'espace apprenant.
- [x] **Disponibilités** : table `trainer_unavailabilities`, saisie sur la fiche formateur ou par le formateur dans son profil. Vue « Formateurs » du planning. Le formulaire de session signale les conflits (`trainerConflicts()`) sans bloquer.
- [x] Tableau Qualiopi : 20 indicateurs suivis (ajout du 19).

### Phase 30 : P1 avis des formateurs, entreprises et financeurs
- [x] **Migrations 042 et 043** : types `satisfaction_entreprise` et `satisfaction_financeur` (une valeur d'enum ne peut pas servir dans la transaction qui l'ajoute, d'où deux fichiers). Terminer une session crée ces enquêtes, prévues un mois après, si une entreprise ou un financement accordé y est rattaché. Même page publique `/satisfaction/:token` ; ces répondants peuvent signer (`answers.respondent_name`), les stagiaires jamais. Seule l'équipe lit ces enquêtes.
- [x] **Note des formateurs** (ind. 21) : questions marquées `topic: 'formateur'`, calcul par `trainerResults()`, carte « Avis des stagiaires » sur la fiche formateur et classement des statistiques. Un formateur ou une entreprise ne peut plus écrire dans `evaluation_responses` avec son compte.
- [x] **Action depuis une enquête** (ind. 32) : `ImprovementsCard` liste les questions sous 3,5 / 5 (`WEAK_RATING`) et préremplit l'action, `source_type = 'evaluation'`.

### Phase 31 : Signature électronique Docusign
- [x] **Fonction `request-signature`** (`send`, `sync`, `cancel`, et `?hook=1` appelé par Docusign). Appels Docusign dans `docusign.ts`, sans dépendance à Deno pour être testés par Vitest. Le message reçu de Docusign n'est jamais cru : il indique seulement quelle enveloppe relire.
- [x] **Migration 044** : `signature_requests` est en lecture seule pour l'équipe, seule la fonction y écrit. Une seule demande ouverte par document (index unique).
- [x] **PDF** : la signature est placée grâce à des repères écrits en blanc (`/sig_client/`, `/sig_organisme/`, `/date_client/`). Ne pas les retirer de `QuotePDF` et `ConventionPDF`. La fonction lit leur position avec `unpdf` et la donne à Docusign : la recherche de repères de Docusign (`anchorString`) place mal la signature dans les PDF de react-pdf.
- [x] Document signé : rangé dans le bucket `documents` avec le certificat Docusign, devis passé à `accepted`, convention à `signed`.
- Secrets Supabase : `DOCUSIGN_INTEGRATION_KEY`, `DOCUSIGN_USER_ID`, `DOCUSIGN_PRIVATE_KEY`, `DOCUSIGN_ENV=production` une fois l'application validée par Docusign (sinon environnement de test), `DOCUSIGN_ACCOUNT_ID` facultatif. Un seul compte Docusign envoie pour tous les organismes.

### Phase 32 : OPCO des entreprises et recherche par SIRET
- [x] **OPCO** (`commercial/lib/opco.ts`) : la convention collective (IDCC) décide, le code NAF ne donne qu'une réponse probable, jamais enregistrée sans clic. Codes 5100, 5501, 9998 et 9999 = « pas de convention ». Bouton « Renseigner les OPCO » sur la liste des entreprises, calcul automatique à l'import CSV, proposition dans le dossier de financement.
- [x] **Tables** : `opco-idcc.ts` recopie la « Table IDCC-OPCO » de France compétences (data.gouv.fr, version du 15/12/2026), à mettre à jour à chaque nouvelle version. `opco-naf.ts` est une mesure faite sur l'annuaire public, pas une table officielle.
- [x] **Bouton « Compléter »** sur la fiche entreprise : `lookupSiret()` interroge `recherche-entreprises.api.gouv.fr` depuis le navigateur (sans clé). Ne remplace jamais une valeur saisie.
- [x] **Migration 045** : noms des OPCO. Non géré : en outre-mer, Akto traite les demandes de certains OPCO.
- Envoi d'emails : seul un brouillon passe à « envoyé », un devis accepté ou une convention signée gardent leur statut.
- Liens « mot de passe oublié » et invitation : si l'adresse demandée n'est pas autorisée dans Supabase, le lien arrive sur l'accueil. `src/lib/password-link.ts`, importé en premier dans `main.tsx`, le ramène sur `/reset-password`.

### Phase 33 : Les 33 indicateurs Qualiopi (guide de lecture V10, novembre 2026)
- [x] **Référentiel** : `quality/lib/referential.ts` contient le texte officiel, le niveau attendu et des exemples de preuves. À comparer à chaque nouvelle version du guide.
- [x] **Calcul** (`scoring.ts`) : 25 indicateurs notés depuis le CRM. Un indicateur n'est jamais conforme par défaut : `score: null` = « à évaluer » (compte pour zéro), `toConfirm` = la note plafonne à 60 tant que l'organisme n'a pas confirmé ce que le CRM ne voit pas. `isStrict()` = un respect partiel est déjà une non-conformité majeure, donc 100 % exigés.
- [x] **Migration 046** : `qualiopi_assessments`, une ligne par organisme et indicateur, écrite par l'administrateur et le gestionnaire. L'évaluation saisie remplace le calcul ; `status` NULL = retour au calcul. `qualiopi_evidence` (migration 007) reste inutilisée.
- [x] Taux de résultat (ind. 2 et 3) enfin saisissables dans `FormationForm`.

### Phase 34 : Assistant IA (Claude)
- [x] **Fonction `ai-assistant`** : textes de la fiche formation, modules du programme, veille. Consignes, formats et contrôles dans `prompts.ts`, sans dépendance à Deno (testé par Vitest). Secret `ANTHROPIC_API_KEY` ; facultatifs : `AI_MONTHLY_BUDGET_USD` (toute la plateforme, 5 par défaut), `AI_MONTHLY_CALLS` (par organisme, 200 par défaut).
- [x] **Règles** : l'IA propose, une personne valide avant tout enregistrement. Seuls les champs listés dans `FORMATION_FIELDS` partent chez Anthropic. Ne jamais envoyer de donnée de stagiaire ni de handicap.
- [x] **Migration 047** : `ai_usage` (dépenses ; coût et erreurs non lisibles depuis l'application), `start_ai_run()` réserve chaque appel et applique les limites, `watch_suggestions` commune à tous les organismes.
- [x] **Veille** : recherche mensuelle par `pg_cron` (le 2 du mois), secret partagé `ai_cron_secret` dans Vault. Recherche limitée à `WATCH_DOMAINS`, et un lien absent des résultats de recherche est écarté. Chaque organisme ajoute ce qu'il retient à son journal ; « Ce que cela change pour vous » reste vide, à remplir par la personne.
- Modèle Haiku, choisi pour son prix (`MODEL` et `costOf()` dans `prompts.ts` vont ensemble). Coûts mesurés : environ 0,08 $ par recherche de veille, 0,001 $ par texte.

### Phase 35 : IA pour la qualité
- [x] **Trois propositions** : analyse d'une enquête (ind. 30), pistes et projet de réponse pour une réclamation (ind. 31), préparation d'une revue qualité (ind. 32). Le navigateur n'envoie que l'identifiant : la fonction lit elle-même les lignes de l'organisme.
- [x] **`quality.ts`** : tout texte libre passe par `redactor()` (noms connus de l'organisme, emails, téléphones). Un commentaire qui touche à la santé ou au handicap (`mentionsHealth()`) n'est pas envoyé ; une réclamation sur ce sujet est refusée. Un prénom sans majuscule ou inconnu de l'organisme n'est pas masqué.
- [x] **Migration 048** : `evaluation_analyses`, l'analyse retenue par l'équipe. Table à part, car apprenants et formateurs lisent `evaluations`.

### Phase 36 : Apprentissage (CFA) et données confidentielles
- [x] **Migration 049** : handicap et notes internes d'un bénéficiaire sont dans `beneficiary_private` (équipe, et formateur pour ses sessions). RLS ne masque pas une colonne : ne jamais remettre une information confidentielle dans une table que l'entreprise lit (`beneficiaries`, `enrollments`). Les anciennes colonnes de `beneficiaries` restent vides, une contrainte l'impose. Passer par `use-beneficiaries.ts`, qui sépare et regroupe les deux tables.
- [x] **Migration 050** : `apprenticeship_periods` (livret), `enrollments.apprentice_checklist` (ind. 15), règles de `apprentice_visits`. Les avis de l'apprenti et de l'entreprise ne s'écrivent que par la RPC `comment_apprenticeship_period`, qui choisit la colonne d'après le compte : l'organisme ne peut pas les modifier.
- [x] **Écrans** (`src/features/apprenticeship/`) : `/dashboard/apprentissage` (ce qui manque pour chaque apprenti), livret, visites et informations d'arrivée sur la fiche inscription, `/espace-entreprise/apprentis`, livret dans l'espace apprenant. Maître d'apprentissage choisi parmi les contacts de l'entreprise.
- [x] Tableau Qualiopi : 27 indicateurs notés (ajout des 13 et 15).

### Phase 37 : CFA, accompagnement, examens et insertion
- [x] **Migration 051** : `exams`, `outcome_followups`, `support_actions` (type `accompagnement` ou `insertion`), `support_cases`, et `quality_reviews.kind` (`qualite` ou `conseil`).
- [x] **Signalements** (violences, discrimination, rupture) : lisibles seulement par l'administrateur et le gestionnaire, y compris dans l'audit. Ne jamais les montrer au commercial, au formateur ou à l'entreprise, ni les envoyer à l'IA.
- [x] **Écrans** : `/dashboard/examens` (ind. 16), `/dashboard/accompagnement` (14), `/dashboard/insertion` (29, suivi à 3, 6 et 12 mois), conseil de perfectionnement dans `/dashboard/revues` (20). Examens et suivis se saisissent sur la fiche inscription ; le candidat voit ses examens, l'entreprise non.
- [x] Alertes « À traiter » : signalement sans suite, inscription à un examen à faire sous 14 jours.
- [x] Tableau Qualiopi : 31 indicateurs notés. Restent à évaluer à la main : 28 et 33.

### Phase 38 : CFA, enseignements, partenaires et calendrier de l'alternance
- [x] **Migrations 052 et 053** : type d'enquête `evaluation_enseignements` (ind. 33), créé à la fin d'une session de catégorie `cfa` et à la main en cours d'année. Même page publique `/satisfaction/:token`. Formateurs et entreprises ne lisent pas cette enquête ; le formateur de la session lit seulement la synthèse écrite par l'équipe (`teaching_reviews`, `SharedReviewsCard`). Pas d'analyse par l'IA pour ce type. `hasPublicLink()` dit quels types ont un lien public.
- [x] **Partenaires** `/dashboard/partenaires` (ind. 28) : `partnerships`, `partner_exchanges`, `documents.partnership_id`, réservés à l'équipe. Les entreprises qui accueillent un apprenti sont proposées.
- [x] **Calendrier de l'alternance** (ind. 13) : `sessions.alternance_calendar` = `{ weeks: { lundi: 'centre' | 'entreprise' | 'mixte' | 'conges' }, note }`, lu avec `readCalendar()`. Un calendrier par session, saisi sur sa fiche, visible par le formateur, l'apprenti et l'entreprise, avec PDF. Une session dupliquée ne le reprend pas.
- [x] Tableau Qualiopi : les 33 indicateurs ont un calcul, mais certains restent « à évaluer » sans donnée.

### Phase 39 : Dossier d'inscription et rétractation
- [x] **Migration 054** : `onboarding_settings` (livret, règlement, envoi automatique ; administrateur et gestionnaire), `enrollment_welcomes` (lien personnel et preuve d'acceptation, une ligne par inscription créée par trigger, en lecture seule). Le lien n'est pas dans `enrollments`, que le formateur et l'entreprise lisent. Livret et règlement choisis deviennent lisibles par tout l'organisme : un trigger refuse un document rattaché à une personne.
- [x] **Page publique `/inscription/:token`** : convocation PDF, livret, règlement à accepter. Lien valable jusqu'à 90 jours après la session.
- [x] **Fonction `enrollment-welcome`** : envoi par l'équipe (`WelcomeCard`, `SessionWelcomeCard`), envoi quotidien par `pg_cron` si l'organisme l'a activé (`due_welcomes()`, arrêt après trois échecs), et accès public aux deux documents. Texte dans `message.ts`, remplacé par le modèle d'email « Convocation » par défaut. Le lien n'est pas suivi : `viewed_at` suffit.
- [x] **Rétractation** (`enrollments/lib/withdrawal.ts`) : 10 jours, 14 à distance ou hors des locaux, reporté au jour ouvrable suivant. `WithdrawalCard` pour les inscriptions sans entreprise. Le délai CPF est géré par Mon Compte Formation.

### Phase 40 : Contrat des particuliers et échéancier
- [x] **Migration 055** : `training_contracts` (un par inscription sans entreprise, équipe seulement), écrit par la RPC `save_training_contract`, refusée une fois le contrat signé, envoyé en signature ou facturé. La signature reste sur l'inscription (`convention_signed`, `convention_date`, `retraction_deadline`).
- [x] **Échéancier** (`src/features/contracts/installments.ts`) : aucun paiement avant la fin du délai de rétractation, 30 % au maximum avant le début (L.6353-6). `invoice_contract_installment` crée la facture brouillon d'une échéance ; `invoices.training_contract_id` + `contract_installment` empêchent de facturer deux fois. Le TTC fait foi, la TVA en est déduite.
- [x] **Signature Docusign** : type `contrat`, seulement si le contrat prévoit une signature à distance (délai de 14 jours et formulaire de rétractation dans le PDF). `withdrawal.ts` est dans `request-signature/`, partagé avec l'application.
- [x] **PDF** : avec react-pdf, tout style qui a `lineHeight` doit aussi avoir `fontSize`, sinon l'interligne est calculé sur 18 points.
- Facture d'un particulier (`beneficiary_id` sans `company_id`) : l'indemnité de 40 € n'y figure pas.

### Phase 41 : Alertes réglables et résumé par email
- [x] **Migration 056** : `my_alerts()` compte tout ce qui attend, avec les droits de la personne connectée (SECURITY INVOKER). La cloche, l'accueil et l'email l'utilisent : ne pas recalculer une alerte côté navigateur. Textes, liens et délais par défaut dans `supabase/functions/alert-digest/alerts.ts`. Une nouvelle alerte s'ajoute aux deux endroits (`alerts.test.ts` compare la migration : l'adapter si une migration suivante remplace la fonction).
- [x] **Réglages** `/dashboard/alertes`, propres à chaque membre de l'équipe : `alert_preferences` (alertes masquées, jours avant, fréquence des emails, « jamais » par défaut). Un signalement ne peut pas être masqué.
- [x] **Email** : `prepare_alert_emails()` (pg_cron, 5 h 11 UTC les jours ouvrés) prend l'identité de chaque destinataire pour que RLS s'applique, écrit dans `alert_emails`, puis la fonction `alert-digest` envoie (5 h 16). Lundi : tout ; autres jours : seulement s'il y a du nouveau. L'email ne contient que des nombres, aucun nom.
- [x] Nouvelles alertes : BPF à déclarer (60 jours avant le 31 mai, jusqu'au 30 juin), fin de la certification Qualiopi, devis et contrats de sous-traitance qui se terminent.

### Phase 42 : Handicap (ind. 26)
- [x] **Migration 057** : `disability_partners`, carnet lisible par l'équipe et les formateurs, modifiable par l'équipe. Table à part de `partnerships`, réservée à l'équipe et comptée dans l'indicateur 28. `individual_adaptations.disability_partner_id` = partenaire sollicité pour une adaptation.
- [x] **Page `/dashboard/handicap`** (`src/features/disability/`) : référent, partenaires, personnes accompagnées et accessibilité des lieux (ces deux derniers pour l'équipe seulement). Les acteurs proposés n'ont pas de coordonnées préremplies, car elles dépendent du territoire.
- [x] **Accessibilité d'un lieu** : contrôle en 9 points dans `locations.accessibility_checks`, lu avec `readChecks()`. `is_accessible` est déduit du contrôle, ne pas le rendre saisissable.
- [x] Type de formation d'équipe « Sensibilisation au handicap ». L'indicateur 26 demande un référent et au moins un partenaire.

### Phase 43 : Envoi des questionnaires par email (ind. 30 et 33)
- [x] **Migration 058** : `survey_invitations` (à qui le lien est parti, équipe seulement, écrit par la fonction), réglages `survey_*` dans `onboarding_settings` (désactivés par défaut), `survey_recipients()` (destinataires, avec les droits de l'appelant) et `due_survey_emails()` (envois du matin).
- [x] **Fonction `survey-send`** : envoi par l'équipe ou par `pg_cron` (4 passages de 50 entre 4 h 05 et 4 h 50 UTC, avant les alertes), secret partagé avec `enrollment-welcome`. L'envoi est noté avant le départ de l'email et annulé en cas d'échec. Arrêt après trois échecs ; la limite d'envoi de Resend n'est pas comptée comme un échec.
- [x] **Anonymat** : ne jamais relier une invitation à une réponse, ni suivre l'ouverture ou le clic. La relance (une seule, après 7 jours) part donc à tous les invités.
- [x] **Règles** : un questionnaire de plus de 14 jours ne part pas seul. Une adresse par entreprise (contact formation, autre contact, puis entreprise). Les financeurs restent à la main, faute d'adresse fiable.

### Phase 44 : Pages légales
- [x] **`src/features/legal/`** : `/mentions-legales`, `/confidentialite`, `/sous-traitance` (article 28 du RGPD). L'identité de l'éditeur est dans `PUBLISHER` (`publisher.ts`) ; si elle vaut `null`, les pages répondent « introuvable » et `LegalLinks` n'affiche rien.
- [x] **À tenir à jour** : ces pages décrivent ce que fait le code. Tout nouveau prestataire s'ajoute à `PROCESSORS`, tout changement du suivi des emails ou de l'IA se répercute dans le texte et dans `UPDATED_ON`. Garanties de Docusign à vérifier avant son passage en production.
- **Plus aucun suivi des emails** (migration 059) : la recommandation de la CNIL du 12 mars 2026 demande le consentement pour mesurer l'ouverture par personne. Ne pas remettre de pixel ni de lien traqué. `email-track` reste en ligne sans rien enregistrer, pour que les liens des emails déjà envoyés fonctionnent. `email_events` et les compteurs de `document_emails` ne sont plus alimentés.
- Inscription : l'organisme et le SIRET ne sont demandés qu'à l'étape `/onboarding`.

### Phase 45 : Offres, essai et paiement Stripe
- [x] **Offres** dans `supabase/functions/billing/plans.ts`, partagé avec l'application : Indépendant 29 €/mois ou 290 €/an, Équipe et CFA 59 € ou 590 €, Fondateur 149 €/an (20 places). Un montant modifié crée un nouveau prix dans Stripe, les abonnés gardent l'ancien.
- [x] **Migration 060** : `subscriptions`, une ligne par organisme, essai d'un mois créé par trigger, écrite seulement par la fonction `billing`. `complimentary` = accès offert, à poser en SQL (l'organisme d'origine l'a). Sans offre, `require_plan()` bloque la création d'entreprises, bénéficiaires, formations, sessions, inscriptions et devis ; tout le reste continue.
- [x] **Limites** : un compte administratif pour Indépendant et Fondateur (`limit_seats`), signatures Docusign par mois (`signatures_left`), pas d'IA sans offre. `checkPlan()` affiche la raison avant l'appel, la base fait foi.
- [x] **Fonction `billing`** (`checkout`, `portal`, `sync`, et `?hook=1` appelé par Stripe, jamais cru sur parole : on relit le client). Elle crée elle-même produits, prix, portail et webhook. Seul secret : `STRIPE_SECRET_KEY`.
- [x] **Écrans** : tarifs sur l'accueil, `/dashboard/abonnement` (administrateur), bandeau sept jours avant la fin de l'essai, `/conditions-de-vente`, export ZIP de toutes les données (`EXPORTED_TABLES` : y ajouter toute nouvelle table).
- **À tenir à jour** : `TERMS_VERSION` à chaque changement des conditions de vente ; `SIGNATURE_LIVE` à `true` quand Docusign passe en production ; `INVOICE_FOOTER` (`billing/index.ts`) et `vatNumber` si l'éditeur devient redevable de la TVA. La suppression d'un espace trois mois après la fin se fait à la main.

### Phase 46 : Vidéo de présentation et prospection
- [x] **Vidéo** (`video/`, voir son README) : animation calculée image par image (`film.js`), musique composée par `music.py`, voix enregistrée par l'éditeur (`video/voice/`, une phrase par fichier). Le minutage suit la durée des voix. Fichiers publiés dans `public/video/` : version longue, version courte, affiche, aperçu pour les emails et les réseaux, sous-titres.
- [x] **`ProductVideo`** : rien n'est chargé avant le premier clic, invitation à créer un compte à la fin. Sur l'accueil et sur `/decouvrir`, page où mènent les emails de prospection.
- [x] **Messages** : `docs/prospection-emails.md`. Aucun suivi d'ouverture. Le traitement des données des prospects est décrit dans la page Confidentialité.
- **À tenir à jour** : la vidéo cite 33 indicateurs, l'essai d'un mois et l'absence de carte bancaire. La version du site (`site`, `site-court`) laisse de côté la scène de signature, listée dans `pending` de `script.json`. Quand Docusign passe en production : vider `pending`, puis refaire le minutage, la musique et les deux rendus.
