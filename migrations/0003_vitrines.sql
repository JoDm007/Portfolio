-- Les « autres projets GitHub » rejoignent la vitrine des projets.
INSERT INTO contenu (type, position, data)
SELECT 'projet', (SELECT COALESCE(MAX(position), 0) FROM contenu WHERE type = 'projet') + position,
  json_object('titre', data ->> '$.titre', 'resume', json(data -> '$.detail'), 'code', data ->> '$.lien')
FROM contenu WHERE type = 'depot';
DELETE FROM contenu WHERE type = 'depot';

-- Certificats : « Titre, organisme, année » devient un titre et un détail séparés.
UPDATE contenu SET data = json_object(
  'titre', json_object(
    'fr', substr(data ->> '$.titre.fr', 1, instr((data ->> '$.titre.fr') || ', ', ', ') - 1),
    'en', substr(data ->> '$.titre.en', 1, instr((data ->> '$.titre.en') || ', ', ', ') - 1)),
  'detail', json_object(
    'fr', substr(data ->> '$.titre.fr', instr((data ->> '$.titre.fr') || ', ', ', ') + 2),
    'en', substr(data ->> '$.titre.en', instr((data ->> '$.titre.en') || ', ', ', ') + 2)))
WHERE type = 'certification';
