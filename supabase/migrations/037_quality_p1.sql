-- Migration 037: cold satisfaction surveys (ind. 30), subcontractor files and evaluations (ind. 27).
-- Dependances : 006 (documents), 008 (subcontractors), 033 (satisfaction)

ALTER TYPE public.document_type ADD VALUE IF NOT EXISTS 'contrat_sous_traitance';
ALTER TYPE public.document_type ADD VALUE IF NOT EXISTS 'charte_qualite';

ALTER TABLE public.documents
  ADD COLUMN subcontractor_id UUID REFERENCES public.subcontractors(id) ON DELETE SET NULL;
CREATE INDEX idx_documents_subcontractor ON public.documents(subcontractor_id);

-- Closing a session opens its end-of-training survey and plans the one sent three months later.
CREATE OR REPLACE FUNCTION public.open_satisfaction_survey()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.evaluations (organization_id, session_id, formation_id, eval_type, title, scheduled_date)
  SELECT NEW.organization_id, NEW.id, NEW.formation_id, v.eval_type, v.prefix || f.title, v.scheduled_date
    FROM public.formations f
   CROSS JOIN (VALUES
     ('satisfaction_chaud'::public.eval_type, 'Satisfaction : ', NEW.end_date),
     ('satisfaction_froid'::public.eval_type, 'Satisfaction à froid : ', (NEW.end_date + INTERVAL '3 months')::DATE)
   ) AS v(eval_type, prefix, scheduled_date)
   WHERE f.id = NEW.formation_id
     AND NOT EXISTS (
       SELECT 1 FROM public.evaluations e
        WHERE e.session_id = NEW.id AND e.eval_type = v.eval_type
     );
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.open_satisfaction_survey() FROM PUBLIC, anon, authenticated;

CREATE TABLE public.subcontractor_evaluations (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subcontractor_id UUID NOT NULL REFERENCES public.subcontractors(id) ON DELETE CASCADE,
  session_id       UUID REFERENCES public.sessions(id) ON DELETE SET NULL,
  evaluated_at     DATE NOT NULL DEFAULT CURRENT_DATE,
  score            INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
  comment          TEXT,
  evaluated_by     UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_subcontractor_evaluations ON public.subcontractor_evaluations(subcontractor_id);

ALTER TABLE public.subcontractor_evaluations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "subcontractor_evaluations_staff_all"
  ON public.subcontractor_evaluations FOR ALL
  USING (
    public.is_staff()
    AND EXISTS (
      SELECT 1 FROM public.subcontractors s
       WHERE s.id = subcontractor_id AND s.organization_id = public.organization_id()
    )
  );

-- The subcontractor shows its latest evaluation, whatever the order of entry.
CREATE OR REPLACE FUNCTION public.refresh_subcontractor_score()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_id UUID := COALESCE(NEW.subcontractor_id, OLD.subcontractor_id);
  v_last public.subcontractor_evaluations;
BEGIN
  SELECT * INTO v_last
    FROM public.subcontractor_evaluations e
   WHERE e.subcontractor_id = v_id
   ORDER BY e.evaluated_at DESC, e.created_at DESC
   LIMIT 1;
  UPDATE public.subcontractors
     SET last_evaluation_date = v_last.evaluated_at, last_evaluation_score = v_last.score
   WHERE id = v_id;
  RETURN NULL;
END;
$$;

CREATE TRIGGER refresh_subcontractor_score
  AFTER INSERT OR UPDATE OR DELETE ON public.subcontractor_evaluations
  FOR EACH ROW EXECUTE FUNCTION public.refresh_subcontractor_score();
