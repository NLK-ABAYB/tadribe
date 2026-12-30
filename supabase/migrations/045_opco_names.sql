-- Migration 045: names of the OPCOs as they write them.
UPDATE public.opcos SET name = 'OPCO Mobilités' WHERE code = 'MOBILITES';
UPDATE public.opcos SET name = 'OPCO Santé' WHERE code = 'SANTE';
UPDATE public.opcos SET name = 'L''Opcommerce' WHERE code = 'COMMERCE';
UPDATE public.opcos SET name = 'Atlas' WHERE code = 'ATLAS';
UPDATE public.opcos SET name = 'Afdas' WHERE code = 'AFDAS';
UPDATE public.opcos SET name = 'Akto' WHERE code = 'AKTO';
UPDATE public.opcos SET name = 'Ocapiat' WHERE code = 'OCAPIAT';
