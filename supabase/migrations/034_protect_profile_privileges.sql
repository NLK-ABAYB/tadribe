-- Migration 034: stop users from granting themselves rights.
--
-- profiles_update_self lets everyone edit their own row, role and
-- organization_id included: any learner could become admin_of, or join another
-- organisation. RLS cannot restrict columns, so a trigger does.
--
-- It only applies to direct API calls (role "authenticated"). The
-- SECURITY DEFINER functions (bootstrap_organization) and the service role
-- (invite-user) keep managing these columns.

CREATE OR REPLACE FUNCTION public.protect_profile_privileges()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF (NEW.id, NEW.organization_id, NEW.beneficiary_id, NEW.contact_id)
     IS DISTINCT FROM (OLD.id, OLD.organization_id, OLD.beneficiary_id, OLD.contact_id) THEN
    RAISE EXCEPTION 'Ce rattachement ne peut pas être modifié' USING ERRCODE = '42501';
  END IF;

  IF (NEW.role, NEW.is_active, NEW.is_referent_handicap, NEW.is_referent_mobilite)
     IS DISTINCT FROM (OLD.role, OLD.is_active, OLD.is_referent_handicap, OLD.is_referent_mobilite)
     AND public.is_admin() IS NOT TRUE THEN
    RAISE EXCEPTION 'Seul un administrateur peut modifier les droits' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER protect_profile_privileges
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileges();

-- Evaluation answers: only for surveys the respondent can see.
DROP POLICY "eval_resp_apprenant_insert" ON public.evaluation_responses;
CREATE POLICY "eval_resp_apprenant_insert"
  ON public.evaluation_responses FOR INSERT
  WITH CHECK (
    public.user_role() IN ('apprenant', 'apprenti')
    AND beneficiary_id IN (SELECT public.apprenant_beneficiary_ids())
    AND evaluation_id IN (
      SELECT id FROM public.evaluations
       WHERE is_active AND session_id IN (SELECT public.apprenant_session_ids())
    )
  );

DROP POLICY "eval_resp_entreprise_insert" ON public.evaluation_responses;
CREATE POLICY "eval_resp_entreprise_insert"
  ON public.evaluation_responses FOR INSERT
  WITH CHECK (
    public.user_role() = 'entreprise'
    AND respondent_type = 'entreprise'
    AND evaluation_id IN (SELECT id FROM public.evaluations WHERE organization_id = public.organization_id())
  );

DROP POLICY "eval_resp_formateur_insert" ON public.evaluation_responses;
CREATE POLICY "eval_resp_formateur_insert"
  ON public.evaluation_responses FOR INSERT
  WITH CHECK (
    public.user_role() = 'formateur'
    AND respondent_type = 'formateur'
    AND evaluation_id IN (SELECT id FROM public.evaluations WHERE organization_id = public.organization_id())
  );
