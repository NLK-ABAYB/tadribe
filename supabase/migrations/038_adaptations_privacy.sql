-- Les adaptations individuelles (ind. 10) peuvent révéler un handicap. La règle
-- d'origine les ouvrait à tout l'organisme, apprenants et entreprises compris :
-- seuls l'équipe (règle existante) et le formateur de la session les lisent.
ALTER POLICY "adaptations_read_org" ON public.individual_adaptations
  TO authenticated
  USING (
    public.user_role() = 'formateur'
    AND enrollment_id IN (
      SELECT e.id FROM public.enrollments e
      WHERE e.organization_id = public.organization_id()
        AND e.session_id IN (SELECT public.formateur_session_ids())
    )
  );
ALTER POLICY "adaptations_read_org" ON public.individual_adaptations
  RENAME TO "adaptations_formateur_select";

-- Une formation suivie ou un entretien ne concerne qu'un membre de l'organisme.
ALTER POLICY "staff_training_admin_all" ON public.staff_training
  WITH CHECK (
    organization_id = public.organization_id() AND public.is_admin()
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.organization_id = staff_training.organization_id)
  );
ALTER POLICY "staff_training_gestionnaire_all" ON public.staff_training
  WITH CHECK (
    organization_id = public.organization_id() AND public.user_role() = 'gestionnaire'
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.organization_id = staff_training.organization_id)
  );
ALTER POLICY "interviews_admin_all" ON public.professional_interviews
  WITH CHECK (
    organization_id = public.organization_id() AND public.is_admin()
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.organization_id = professional_interviews.organization_id)
  );
