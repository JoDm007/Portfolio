-- Compétences humaines, ajoutées à la suite des compétences existantes.
INSERT INTO contenu (type, position, data)
SELECT 'competence', (SELECT COALESCE(MAX(position), 0) FROM contenu WHERE type = 'competence') + n, d FROM (
  SELECT 1 AS n, '{"titre":{"fr":"Projet et leadership","en":"Projects and leadership"},"detail":{"fr":"Gestion de projet (NASA Space Apps), travail d’équipe (Lomé Summer School on AI), leadership d’équipe transverse, management","en":"Project management (NASA Space Apps), teamwork (Lomé Summer School on AI), cross-functional team leadership, management"}}' AS d
  UNION ALL SELECT 2, '{"titre":{"fr":"Communication","en":"Communication"},"detail":{"fr":"Pitch (JPOPE 2026, journées portes ouvertes des projets étudiants), prise de parole en public et partage des connaissances (IPNET, Lomé Summer School on AI), aisance relationnelle","en":"Pitching (JPOPE 2026, student project open days), public speaking and knowledge sharing (IPNET, Lomé Summer School on AI), interpersonal skills"}}'
  UNION ALL SELECT 3, '{"titre":{"fr":"Méthode et état d’esprit","en":"Method and mindset"},"detail":{"fr":"Esprit critique, analyse, rigueur, précision, curiosité, autonomie, discipline, persévérance, résilience","en":"Critical thinking, analysis, rigour, precision, curiosity, autonomy, discipline, grit, resilience"}}'
);
