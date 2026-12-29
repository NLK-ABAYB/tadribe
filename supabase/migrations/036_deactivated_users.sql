-- Désactiver un utilisateur ne lui retirait aucun accès : les fonctions
-- utilisées par toutes les règles RLS ignorent désormais les profils inactifs.
CREATE OR REPLACE FUNCTION public.organization_id()
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT organization_id FROM public.profiles WHERE id = auth.uid() AND is_active IS NOT FALSE
$$;

CREATE OR REPLACE FUNCTION public.user_role()
RETURNS public.user_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND is_active IS NOT FALSE
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role IN ('admin_of', 'gestionnaire', 'commercial')
  FROM public.profiles WHERE id = auth.uid() AND is_active IS NOT FALSE
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role = 'admin_of'
  FROM public.profiles WHERE id = auth.uid() AND is_active IS NOT FALSE
$$;

-- Référentiels communs à tous les organismes : l'administrateur d'un organisme
-- pouvait les modifier pour tous les autres. Ils s'alimentent par migration.
DROP POLICY IF EXISTS "opcos_manage_admin" ON public.opcos;
DROP POLICY IF EXISTS "certifications_manage_admin" ON public.certifications;
