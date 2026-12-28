-- Seguimiento de las PQR (Ley 1480, art. 50 lit. g, de la Ley 2439 de 2024): con el radicado y un código que
-- solo conoce quien radicó, /reclamos/estado/ muestra en qué va el caso. Columna nueva y opcional: las
-- solicitudes anteriores siguen funcionando sin ella.
ALTER TABLE solicitudes ADD COLUMN codigo TEXT;
