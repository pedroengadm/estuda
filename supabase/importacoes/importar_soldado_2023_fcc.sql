-- ============================================================================
-- Importa as questoes do Soldado PM-BA FCC 2023 como rascunho (nao publica).
-- Executar depois das migracoes 001, 002 e 003 e, se aplicavel, depois da
-- importacao de 2009 (os IDs desta importacao sao proprios e nao colidem).
-- Fonte: supabase/importacoes/soldado_2023_fcc.json
-- Conferido contra: provas-pm-ba/soldado/2023_fcc/prova.pdf e gabarito.pdf
-- Gerado por: scripts/gerar-importacao-soldado-2023.mjs
--
-- Regras desta importacao:
--   * toda questao NOVA nasce com status = 'rascunho', is_teste = false,
--     ativo = true e observacao_importacao do JSON (NULL nas incluidas),
--     independentemente de status_inicial do JSON (metadado legado de revisao);
--   * IDs proprios de 2023: questoes ba..., alternativas bb..., materias ac...;
--     os IDs de 2009 (aa..., ab...) nao sao reutilizados nem alterados;
--   * INSERT ... ON CONFLICT DO NOTHING: se o registro ja existir (inclusive
--     publicado ou editado pela administracao), NADA e sobrescrito;
--     alternativas e vinculos so sao inseridos para questoes que nao existiam;
--   * a trava final so verifica as questoes NOVAS desta execucao;
--   * o script nao inventa texto, nao desativa constraints e nao altera 001,
--     002, 003, o JSON ou o SQL de 2009.
--
-- Total importado: 71 questoes e 355 alternativas.
-- Questoes omitidas (9): Q3, Q4, Q5, Q7, Q10, Q13, Q17, Q29, Q55.
--
--   * Q3 NAO e inserida: depende de sublinhado no PDF: o termo sublinhado é “dissensões”; sem a marcação, o enunciado fica ambíguo.
--   * Q4 NAO e inserida: depende de sublinhados no PDF: os pronomes sublinhados são os dois “que” dos trechos citados; sem a marcação, não é possível identificar os pronomes.
--   * Q5 NAO e inserida: depende de sublinhados no PDF nas alternativas (A “pronto”, B “esse”, C “aliás”, D “muita”, E “frente”); sem a marcação, o enunciado fica ambíguo.
--   * Q7 NAO e inserida: depende de sublinhados no PDF nas alternativas (A “O senhor”, B “jogo”, C “a honra da torcida”, D “uma frente única”, E “uma besteira dessas”); sem a marcação, o enunciado fica ambíguo.
--   * Q10 NAO e inserida: depende de sublinhado no PDF: o segmento sublinhado é “por ter adotado um padrão de crescimento socialmente perverso.”; sem a marcação, o enunciado fica ambíguo.
--   * Q13 NAO e inserida: as figuras com palitos de fósforo (Figuras 1, 2 e 3) não foram extraídas do PDF; a sequência depende delas.
--   * Q17 NAO e inserida: a figura do terreno com as áreas triangulares e as medidas de 20 m não foi extraída do PDF; a área depende da figura.
--   * Q29 NAO e inserida: o mapa “Bahia: Hidrografia” e os números 1 a 4 da legenda não foram extraídos do PDF; a questão depende do mapa.
--   * Q55 NAO e inserida: o gabarito oficial traz “055 - T” (T = Questão Atribuída a Todos os Candidatos), sem letra de alternativa; não há gabarito A–E oficial para conferir. No PDF, as alternativas (B) e (D) estão repetidas.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Materias novas usadas pela prova (as existentes nao sao alteradas)
-- ----------------------------------------------------------------------------
insert into public.materias (id, slug, nome, ordem) values
  ('ac000000-0000-4000-8000-000000000001'::uuid, 'igualdade-racial-e-de-genero', 'Igualdade Racial e de Gênero', 11),
  ('ac000000-0000-4000-8000-000000000002'::uuid, 'direito-penal-militar', 'Direito Penal Militar', 13)
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- 2. Registra quais questoes de 2023 ainda NAO existiam antes desta execucao
--    (somente elas recebem questoes/alternativas/vinculos nesta rodada)
-- ----------------------------------------------------------------------------
create temporary table _import_pmba_2023_novas (
  id uuid primary key
) on commit drop;

insert into _import_pmba_2023_novas (id)
select v.id
  from (values
    ('ba000000-0000-4000-8000-000000000001'::uuid),
    ('ba000000-0000-4000-8000-000000000002'::uuid),
    ('ba000000-0000-4000-8000-000000000006'::uuid),
    ('ba000000-0000-4000-8000-000000000008'::uuid),
    ('ba000000-0000-4000-8000-000000000009'::uuid),
    ('ba000000-0000-4000-8000-000000000011'::uuid),
    ('ba000000-0000-4000-8000-000000000012'::uuid),
    ('ba000000-0000-4000-8000-000000000014'::uuid),
    ('ba000000-0000-4000-8000-000000000015'::uuid),
    ('ba000000-0000-4000-8000-000000000016'::uuid),
    ('ba000000-0000-4000-8000-000000000018'::uuid),
    ('ba000000-0000-4000-8000-000000000019'::uuid),
    ('ba000000-0000-4000-8000-000000000020'::uuid),
    ('ba000000-0000-4000-8000-000000000021'::uuid),
    ('ba000000-0000-4000-8000-000000000022'::uuid),
    ('ba000000-0000-4000-8000-000000000023'::uuid),
    ('ba000000-0000-4000-8000-000000000024'::uuid),
    ('ba000000-0000-4000-8000-000000000025'::uuid),
    ('ba000000-0000-4000-8000-000000000026'::uuid),
    ('ba000000-0000-4000-8000-000000000027'::uuid),
    ('ba000000-0000-4000-8000-000000000028'::uuid),
    ('ba000000-0000-4000-8000-000000000030'::uuid),
    ('ba000000-0000-4000-8000-000000000031'::uuid),
    ('ba000000-0000-4000-8000-000000000032'::uuid),
    ('ba000000-0000-4000-8000-000000000033'::uuid),
    ('ba000000-0000-4000-8000-000000000034'::uuid),
    ('ba000000-0000-4000-8000-000000000035'::uuid),
    ('ba000000-0000-4000-8000-000000000036'::uuid),
    ('ba000000-0000-4000-8000-000000000037'::uuid),
    ('ba000000-0000-4000-8000-000000000038'::uuid),
    ('ba000000-0000-4000-8000-000000000039'::uuid),
    ('ba000000-0000-4000-8000-000000000040'::uuid),
    ('ba000000-0000-4000-8000-000000000041'::uuid),
    ('ba000000-0000-4000-8000-000000000042'::uuid),
    ('ba000000-0000-4000-8000-000000000043'::uuid),
    ('ba000000-0000-4000-8000-000000000044'::uuid),
    ('ba000000-0000-4000-8000-000000000045'::uuid),
    ('ba000000-0000-4000-8000-000000000046'::uuid),
    ('ba000000-0000-4000-8000-000000000047'::uuid),
    ('ba000000-0000-4000-8000-000000000048'::uuid),
    ('ba000000-0000-4000-8000-000000000049'::uuid),
    ('ba000000-0000-4000-8000-000000000050'::uuid),
    ('ba000000-0000-4000-8000-000000000051'::uuid),
    ('ba000000-0000-4000-8000-000000000052'::uuid),
    ('ba000000-0000-4000-8000-000000000053'::uuid),
    ('ba000000-0000-4000-8000-000000000054'::uuid),
    ('ba000000-0000-4000-8000-000000000056'::uuid),
    ('ba000000-0000-4000-8000-000000000057'::uuid),
    ('ba000000-0000-4000-8000-000000000058'::uuid),
    ('ba000000-0000-4000-8000-000000000059'::uuid),
    ('ba000000-0000-4000-8000-000000000060'::uuid),
    ('ba000000-0000-4000-8000-000000000061'::uuid),
    ('ba000000-0000-4000-8000-000000000062'::uuid),
    ('ba000000-0000-4000-8000-000000000063'::uuid),
    ('ba000000-0000-4000-8000-000000000064'::uuid),
    ('ba000000-0000-4000-8000-000000000065'::uuid),
    ('ba000000-0000-4000-8000-000000000066'::uuid),
    ('ba000000-0000-4000-8000-000000000067'::uuid),
    ('ba000000-0000-4000-8000-000000000068'::uuid),
    ('ba000000-0000-4000-8000-000000000069'::uuid),
    ('ba000000-0000-4000-8000-000000000070'::uuid),
    ('ba000000-0000-4000-8000-000000000071'::uuid),
    ('ba000000-0000-4000-8000-000000000072'::uuid),
    ('ba000000-0000-4000-8000-000000000073'::uuid),
    ('ba000000-0000-4000-8000-000000000074'::uuid),
    ('ba000000-0000-4000-8000-000000000075'::uuid),
    ('ba000000-0000-4000-8000-000000000076'::uuid),
    ('ba000000-0000-4000-8000-000000000077'::uuid),
    ('ba000000-0000-4000-8000-000000000078'::uuid),
    ('ba000000-0000-4000-8000-000000000079'::uuid),
    ('ba000000-0000-4000-8000-000000000080'::uuid)
) as v(id)
 where not exists (select 1 from public.questoes q where q.id = v.id);

-- ----------------------------------------------------------------------------
-- 3. Questoes e alternativas (somente questoes novas; nada e sobrescrito)
--    Questoes omitidas: Q3, Q4, Q5, Q7, Q10, Q13, Q17, Q29, Q55; ver cabecalho
-- ----------------------------------------------------------------------------

-- Q1 - lingua-portuguesa (Interpretação de texto) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000001'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Interpretação de texto',
  'FCC',
  2023,
  1,
  'Na crônica, o chefe da seção acusa o homem que foi à repartição em busca de um documento de ser',
  '1. − Que negócio é esse? Ninguém me atende?

2. A muito custo, atenderam; isto é, confessaram que não podiam atender, por causa do jogo com a Bulgária.

3. − Mas que tenho eu com o jogo com a Bulgária, façam-me o favor? E os senhores por acaso foram escalados para jogar?

4. O chefe da seção aproximou-se, apaziguador:

5. − Desculpe, cavalheiro. Queira voltar na quinta-feira, 14. Quinta-feira não haverá jogo, estaremos mais tranquilos.

6. − Mas prometeram que meu papel ficaria pronto hoje sem falta.

7. − Foi um lapso do funcionário que lhe prometeu tal coisa. Ele não se lembrou da Bulgária. O Brasil lutando com a Bulgária, o senhor quer que o nosso pessoal tenha cabeça fria para informar papéis?

8. − Perdão, o jogo vai ser logo mais, às quinze horas. É meio-dia, e já estão torcendo?

9. − Ah, meu caro senhor, não critique nossos bravos companheiros, que fizeram o sacrifício de vir à repartição trabalhar quando podiam ficar em casa ou na rua, participando da emoção do povo…

10. − Se vieram trabalhar, por que não trabalham?

11. − Porque não podem, ouviu? Porque não podem. O senhor está ficando impertinente. Aliás, disse logo de saída que não tinha nada com o jogo com a Bulgária! O Brasil em guerra − porque é uma verdadeira guerra, como revelam os jornais − nos campos da Europa, e o senhor, indiferente, alienado, perguntando por um vago papel, uma coisinha individual, insignificante, em face dos interesses da pátria!

12. − Muito bem! Muito bem! − funcionários batiam palmas.

13. − Mas, perdão, eu… eu…

14. − Já sei que vai se desculpar. O momento não é para dissensões. O momento é de união nacional, cérebros e corações uníssonos. Vamos, cavalheiro, não perturbe a preparação espiritual dos meus colegas, que estão analisando a Seleção Búlgara e descobrindo meios de frustrar a marcação de Pelé. O senhor acha bem o 4-2-4 ou prefere o 4-3-3?

15. − Bem, eu… eu…

16. − Compreendo que não queira opinar. É muita responsabilidade. Eu aliás não forço opinião de ninguém. Esta algazarra que o senhor está vendo resulta da ampla liberdade de opinião com que se discute a formação do selecionado. Todos querem ajudar, por isso cada um tem sua ideia própria, que não se ajusta com a ideia do outro, mas o resultado é admirável. A unidade pela diversidade. Na hora da batalha, formamos uma frente única.

17. − Está certo, mas será que, voltando na quinta-feira, eu encontro o meu papel pronto mesmo?

18. − Ah, o senhor é terrível, nem numa hora dessas esquece o seu papelzinho! Eu disse quinta-feira? Sim, certamente, pois é dia de folga no campeonato. Mas espere aí, com quatro jogos na quarta-feira, e o gasto de energia que isso determina, como é que eu posso garantir o seu papel para quinta-feira? Quer saber de uma coisa? Seja razoável, meu amigo, procure colaborar. Procure ser bom brasileiro, volte em agosto, na segunda quinzena de agosto é melhor, depois de comemorarmos a conquista do Tri.

19. − E… se não conquistarmos?

20. − Não diga uma besteira dessas! Sai, azar! Vá-se embora, antes que eu perca a cabeça e…

21. Vozes indignadas:

22. − Fora! Fora!

23. O servente sobe na cadeira e comanda o coro:

24. − Bra-sil! Bra-sil! Bra-sil!

25. Estava salva a honra da torcida, e o importuno retirou-se precipitadamente.

(Adaptado de: ANDRADE, Carlos Drummond de. Quando é dia de futebol. São Paulo: Companhia das Letras, 2014)',
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000000101'::uuid, 'ba000000-0000-4000-8000-000000000001'::uuid, 1::smallint, 'A', 'preguiçoso.'),
    ('bb000000-0000-4000-8000-000000000102'::uuid, 'ba000000-0000-4000-8000-000000000001'::uuid, 2::smallint, 'B', 'egoísta.'),
    ('bb000000-0000-4000-8000-000000000103'::uuid, 'ba000000-0000-4000-8000-000000000001'::uuid, 3::smallint, 'C', 'contraditório.'),
    ('bb000000-0000-4000-8000-000000000104'::uuid, 'ba000000-0000-4000-8000-000000000001'::uuid, 4::smallint, 'D', 'resignado.'),
    ('bb000000-0000-4000-8000-000000000105'::uuid, 'ba000000-0000-4000-8000-000000000001'::uuid, 5::smallint, 'E', 'rancoroso.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000001'::uuid)
on conflict (id) do nothing;

-- Q2 - lingua-portuguesa (Interpretação de texto) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000002'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Interpretação de texto',
  'FCC',
  2023,
  2,
  'O cronista expressa uma retificação no seguinte trecho:',
  '1. − Que negócio é esse? Ninguém me atende?

2. A muito custo, atenderam; isto é, confessaram que não podiam atender, por causa do jogo com a Bulgária.

3. − Mas que tenho eu com o jogo com a Bulgária, façam-me o favor? E os senhores por acaso foram escalados para jogar?

4. O chefe da seção aproximou-se, apaziguador:

5. − Desculpe, cavalheiro. Queira voltar na quinta-feira, 14. Quinta-feira não haverá jogo, estaremos mais tranquilos.

6. − Mas prometeram que meu papel ficaria pronto hoje sem falta.

7. − Foi um lapso do funcionário que lhe prometeu tal coisa. Ele não se lembrou da Bulgária. O Brasil lutando com a Bulgária, o senhor quer que o nosso pessoal tenha cabeça fria para informar papéis?

8. − Perdão, o jogo vai ser logo mais, às quinze horas. É meio-dia, e já estão torcendo?

9. − Ah, meu caro senhor, não critique nossos bravos companheiros, que fizeram o sacrifício de vir à repartição trabalhar quando podiam ficar em casa ou na rua, participando da emoção do povo…

10. − Se vieram trabalhar, por que não trabalham?

11. − Porque não podem, ouviu? Porque não podem. O senhor está ficando impertinente. Aliás, disse logo de saída que não tinha nada com o jogo com a Bulgária! O Brasil em guerra − porque é uma verdadeira guerra, como revelam os jornais − nos campos da Europa, e o senhor, indiferente, alienado, perguntando por um vago papel, uma coisinha individual, insignificante, em face dos interesses da pátria!

12. − Muito bem! Muito bem! − funcionários batiam palmas.

13. − Mas, perdão, eu… eu…

14. − Já sei que vai se desculpar. O momento não é para dissensões. O momento é de união nacional, cérebros e corações uníssonos. Vamos, cavalheiro, não perturbe a preparação espiritual dos meus colegas, que estão analisando a Seleção Búlgara e descobrindo meios de frustrar a marcação de Pelé. O senhor acha bem o 4-2-4 ou prefere o 4-3-3?

15. − Bem, eu… eu…

16. − Compreendo que não queira opinar. É muita responsabilidade. Eu aliás não forço opinião de ninguém. Esta algazarra que o senhor está vendo resulta da ampla liberdade de opinião com que se discute a formação do selecionado. Todos querem ajudar, por isso cada um tem sua ideia própria, que não se ajusta com a ideia do outro, mas o resultado é admirável. A unidade pela diversidade. Na hora da batalha, formamos uma frente única.

17. − Está certo, mas será que, voltando na quinta-feira, eu encontro o meu papel pronto mesmo?

18. − Ah, o senhor é terrível, nem numa hora dessas esquece o seu papelzinho! Eu disse quinta-feira? Sim, certamente, pois é dia de folga no campeonato. Mas espere aí, com quatro jogos na quarta-feira, e o gasto de energia que isso determina, como é que eu posso garantir o seu papel para quinta-feira? Quer saber de uma coisa? Seja razoável, meu amigo, procure colaborar. Procure ser bom brasileiro, volte em agosto, na segunda quinzena de agosto é melhor, depois de comemorarmos a conquista do Tri.

19. − E… se não conquistarmos?

20. − Não diga uma besteira dessas! Sai, azar! Vá-se embora, antes que eu perca a cabeça e…

21. Vozes indignadas:

22. − Fora! Fora!

23. O servente sobe na cadeira e comanda o coro:

24. − Bra-sil! Bra-sil! Bra-sil!

25. Estava salva a honra da torcida, e o importuno retirou-se precipitadamente.

(Adaptado de: ANDRADE, Carlos Drummond de. Quando é dia de futebol. São Paulo: Companhia das Letras, 2014)',
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000000201'::uuid, 'ba000000-0000-4000-8000-000000000002'::uuid, 1::smallint, 'A', 'O servente sobe na cadeira e comanda o coro: (23º parágrafo)'),
    ('bb000000-0000-4000-8000-000000000202'::uuid, 'ba000000-0000-4000-8000-000000000002'::uuid, 2::smallint, 'B', '− Muito bem! Muito bem! − funcionários batiam palmas. (12º parágrafo)'),
    ('bb000000-0000-4000-8000-000000000203'::uuid, 'ba000000-0000-4000-8000-000000000002'::uuid, 3::smallint, 'C', '− Está certo, mas será que, voltando na quinta-feira, eu encontro o meu papel pronto mesmo? (17º parágrafo)'),
    ('bb000000-0000-4000-8000-000000000204'::uuid, 'ba000000-0000-4000-8000-000000000002'::uuid, 4::smallint, 'D', 'A muito custo, atenderam; isto é, confessaram que não podiam atender, por causa do jogo com a Bulgária. (2º parágrafo)'),
    ('bb000000-0000-4000-8000-000000000205'::uuid, 'ba000000-0000-4000-8000-000000000002'::uuid, 5::smallint, 'E', 'Estava salva a honra da torcida, e o importuno retirou-se precipitadamente. (25º parágrafo)')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000002'::uuid)
on conflict (id) do nothing;

-- Q6 - lingua-portuguesa (Pontuação) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000006'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Pontuação',
  'FCC',
  2023,
  6,
  'Verifica-se o emprego de vírgula(s) para isolar um vocativo em:',
  '1. − Que negócio é esse? Ninguém me atende?

2. A muito custo, atenderam; isto é, confessaram que não podiam atender, por causa do jogo com a Bulgária.

3. − Mas que tenho eu com o jogo com a Bulgária, façam-me o favor? E os senhores por acaso foram escalados para jogar?

4. O chefe da seção aproximou-se, apaziguador:

5. − Desculpe, cavalheiro. Queira voltar na quinta-feira, 14. Quinta-feira não haverá jogo, estaremos mais tranquilos.

6. − Mas prometeram que meu papel ficaria pronto hoje sem falta.

7. − Foi um lapso do funcionário que lhe prometeu tal coisa. Ele não se lembrou da Bulgária. O Brasil lutando com a Bulgária, o senhor quer que o nosso pessoal tenha cabeça fria para informar papéis?

8. − Perdão, o jogo vai ser logo mais, às quinze horas. É meio-dia, e já estão torcendo?

9. − Ah, meu caro senhor, não critique nossos bravos companheiros, que fizeram o sacrifício de vir à repartição trabalhar quando podiam ficar em casa ou na rua, participando da emoção do povo…

10. − Se vieram trabalhar, por que não trabalham?

11. − Porque não podem, ouviu? Porque não podem. O senhor está ficando impertinente. Aliás, disse logo de saída que não tinha nada com o jogo com a Bulgária! O Brasil em guerra − porque é uma verdadeira guerra, como revelam os jornais − nos campos da Europa, e o senhor, indiferente, alienado, perguntando por um vago papel, uma coisinha individual, insignificante, em face dos interesses da pátria!

12. − Muito bem! Muito bem! − funcionários batiam palmas.

13. − Mas, perdão, eu… eu…

14. − Já sei que vai se desculpar. O momento não é para dissensões. O momento é de união nacional, cérebros e corações uníssonos. Vamos, cavalheiro, não perturbe a preparação espiritual dos meus colegas, que estão analisando a Seleção Búlgara e descobrindo meios de frustrar a marcação de Pelé. O senhor acha bem o 4-2-4 ou prefere o 4-3-3?

15. − Bem, eu… eu…

16. − Compreendo que não queira opinar. É muita responsabilidade. Eu aliás não forço opinião de ninguém. Esta algazarra que o senhor está vendo resulta da ampla liberdade de opinião com que se discute a formação do selecionado. Todos querem ajudar, por isso cada um tem sua ideia própria, que não se ajusta com a ideia do outro, mas o resultado é admirável. A unidade pela diversidade. Na hora da batalha, formamos uma frente única.

17. − Está certo, mas será que, voltando na quinta-feira, eu encontro o meu papel pronto mesmo?

18. − Ah, o senhor é terrível, nem numa hora dessas esquece o seu papelzinho! Eu disse quinta-feira? Sim, certamente, pois é dia de folga no campeonato. Mas espere aí, com quatro jogos na quarta-feira, e o gasto de energia que isso determina, como é que eu posso garantir o seu papel para quinta-feira? Quer saber de uma coisa? Seja razoável, meu amigo, procure colaborar. Procure ser bom brasileiro, volte em agosto, na segunda quinzena de agosto é melhor, depois de comemorarmos a conquista do Tri.

19. − E… se não conquistarmos?

20. − Não diga uma besteira dessas! Sai, azar! Vá-se embora, antes que eu perca a cabeça e…

21. Vozes indignadas:

22. − Fora! Fora!

23. O servente sobe na cadeira e comanda o coro:

24. − Bra-sil! Bra-sil! Bra-sil!

25. Estava salva a honra da torcida, e o importuno retirou-se precipitadamente.

(Adaptado de: ANDRADE, Carlos Drummond de. Quando é dia de futebol. São Paulo: Companhia das Letras, 2014)',
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000000601'::uuid, 'ba000000-0000-4000-8000-000000000006'::uuid, 1::smallint, 'A', 'Ah, o senhor é terrível, nem numa hora dessas esquece o seu papelzinho! (18º parágrafo)'),
    ('bb000000-0000-4000-8000-000000000602'::uuid, 'ba000000-0000-4000-8000-000000000006'::uuid, 2::smallint, 'B', 'Perdão, o jogo vai ser logo mais, às quinze horas. (8º parágrafo)'),
    ('bb000000-0000-4000-8000-000000000603'::uuid, 'ba000000-0000-4000-8000-000000000006'::uuid, 3::smallint, 'C', 'Mas, perdão, eu… eu… (13º parágrafo)'),
    ('bb000000-0000-4000-8000-000000000604'::uuid, 'ba000000-0000-4000-8000-000000000006'::uuid, 4::smallint, 'D', 'Na hora da batalha, formamos uma frente única. (16º parágrafo)'),
    ('bb000000-0000-4000-8000-000000000605'::uuid, 'ba000000-0000-4000-8000-000000000006'::uuid, 5::smallint, 'E', 'Seja razoável, meu amigo, procure colaborar. (18º parágrafo)')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000006'::uuid)
on conflict (id) do nothing;

-- Q8 - lingua-portuguesa (Voz verbal) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000008'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Voz verbal',
  'FCC',
  2023,
  8,
  'Observa-se o emprego de voz passiva em:',
  '1. − Que negócio é esse? Ninguém me atende?

2. A muito custo, atenderam; isto é, confessaram que não podiam atender, por causa do jogo com a Bulgária.

3. − Mas que tenho eu com o jogo com a Bulgária, façam-me o favor? E os senhores por acaso foram escalados para jogar?

4. O chefe da seção aproximou-se, apaziguador:

5. − Desculpe, cavalheiro. Queira voltar na quinta-feira, 14. Quinta-feira não haverá jogo, estaremos mais tranquilos.

6. − Mas prometeram que meu papel ficaria pronto hoje sem falta.

7. − Foi um lapso do funcionário que lhe prometeu tal coisa. Ele não se lembrou da Bulgária. O Brasil lutando com a Bulgária, o senhor quer que o nosso pessoal tenha cabeça fria para informar papéis?

8. − Perdão, o jogo vai ser logo mais, às quinze horas. É meio-dia, e já estão torcendo?

9. − Ah, meu caro senhor, não critique nossos bravos companheiros, que fizeram o sacrifício de vir à repartição trabalhar quando podiam ficar em casa ou na rua, participando da emoção do povo…

10. − Se vieram trabalhar, por que não trabalham?

11. − Porque não podem, ouviu? Porque não podem. O senhor está ficando impertinente. Aliás, disse logo de saída que não tinha nada com o jogo com a Bulgária! O Brasil em guerra − porque é uma verdadeira guerra, como revelam os jornais − nos campos da Europa, e o senhor, indiferente, alienado, perguntando por um vago papel, uma coisinha individual, insignificante, em face dos interesses da pátria!

12. − Muito bem! Muito bem! − funcionários batiam palmas.

13. − Mas, perdão, eu… eu…

14. − Já sei que vai se desculpar. O momento não é para dissensões. O momento é de união nacional, cérebros e corações uníssonos. Vamos, cavalheiro, não perturbe a preparação espiritual dos meus colegas, que estão analisando a Seleção Búlgara e descobrindo meios de frustrar a marcação de Pelé. O senhor acha bem o 4-2-4 ou prefere o 4-3-3?

15. − Bem, eu… eu…

16. − Compreendo que não queira opinar. É muita responsabilidade. Eu aliás não forço opinião de ninguém. Esta algazarra que o senhor está vendo resulta da ampla liberdade de opinião com que se discute a formação do selecionado. Todos querem ajudar, por isso cada um tem sua ideia própria, que não se ajusta com a ideia do outro, mas o resultado é admirável. A unidade pela diversidade. Na hora da batalha, formamos uma frente única.

17. − Está certo, mas será que, voltando na quinta-feira, eu encontro o meu papel pronto mesmo?

18. − Ah, o senhor é terrível, nem numa hora dessas esquece o seu papelzinho! Eu disse quinta-feira? Sim, certamente, pois é dia de folga no campeonato. Mas espere aí, com quatro jogos na quarta-feira, e o gasto de energia que isso determina, como é que eu posso garantir o seu papel para quinta-feira? Quer saber de uma coisa? Seja razoável, meu amigo, procure colaborar. Procure ser bom brasileiro, volte em agosto, na segunda quinzena de agosto é melhor, depois de comemorarmos a conquista do Tri.

19. − E… se não conquistarmos?

20. − Não diga uma besteira dessas! Sai, azar! Vá-se embora, antes que eu perca a cabeça e…

21. Vozes indignadas:

22. − Fora! Fora!

23. O servente sobe na cadeira e comanda o coro:

24. − Bra-sil! Bra-sil! Bra-sil!

25. Estava salva a honra da torcida, e o importuno retirou-se precipitadamente.

(Adaptado de: ANDRADE, Carlos Drummond de. Quando é dia de futebol. São Paulo: Companhia das Letras, 2014)',
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000000801'::uuid, 'ba000000-0000-4000-8000-000000000008'::uuid, 1::smallint, 'A', 'Ninguém me atende? (1º parágrafo)'),
    ('bb000000-0000-4000-8000-000000000802'::uuid, 'ba000000-0000-4000-8000-000000000008'::uuid, 2::smallint, 'B', 'E os senhores por acaso foram escalados para jogar? (3º parágrafo)'),
    ('bb000000-0000-4000-8000-000000000803'::uuid, 'ba000000-0000-4000-8000-000000000008'::uuid, 3::smallint, 'C', 'É meio-dia, e já estão torcendo? (8º parágrafo)'),
    ('bb000000-0000-4000-8000-000000000804'::uuid, 'ba000000-0000-4000-8000-000000000008'::uuid, 4::smallint, 'D', 'Se vieram trabalhar, por que não trabalham? (10º parágrafo)'),
    ('bb000000-0000-4000-8000-000000000805'::uuid, 'ba000000-0000-4000-8000-000000000008'::uuid, 5::smallint, 'E', 'O senhor acha bem o 4-2-4 ou prefere o 4-3-3? (14º parágrafo)')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000008'::uuid)
on conflict (id) do nothing;

-- Q9 - lingua-portuguesa (Crase) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000009'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Crase',
  'FCC',
  2023,
  9,
  'Em conformidade com a norma-padrão da língua portuguesa, as lacunas I, II e III devem ser preenchidas, respectivamente, por:',
  'Será o Brasil o eterno país do futuro? Quase sessenta após ..... I ..... publicação do conhecido livro de Stefan Zweig, não obstante um século de crescimento econômico sobremodo rápido e de modernização espetacular no decurso do qual a sua produção decuplicou e o PIB foi multiplicado por quarenta, o Brasil não consegue superar o seu fantástico atraso social. Graças ..... II ..... bem-sucedida industrialização substitutiva das importações, conduzida nas décadas de 1950, 1960 e 1970, o Brasil se ergueu ..... III ..... posição de nona potência econômica do mundo. É hoje um país mal desenvolvido por ter adotado um padrão de crescimento socialmente perverso. Ostenta uma das mais regressivas repartições da renda no mundo, com diferenças abismais entre a minoria dos ganhadores e a massa dos sacrificados.

(Adaptado de: PINHEIRO, Paulo Sérgio et al. (orgs.). Brasil: um século de transformações. São Paulo: Companhia das Letras, 2001)',
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000000901'::uuid, 'ba000000-0000-4000-8000-000000000009'::uuid, 1::smallint, 'A', 'à – a – à.'),
    ('bb000000-0000-4000-8000-000000000902'::uuid, 'ba000000-0000-4000-8000-000000000009'::uuid, 2::smallint, 'B', 'à – à – a.'),
    ('bb000000-0000-4000-8000-000000000903'::uuid, 'ba000000-0000-4000-8000-000000000009'::uuid, 3::smallint, 'C', 'a – à – a.'),
    ('bb000000-0000-4000-8000-000000000904'::uuid, 'ba000000-0000-4000-8000-000000000009'::uuid, 4::smallint, 'D', 'a – à – à.'),
    ('bb000000-0000-4000-8000-000000000905'::uuid, 'ba000000-0000-4000-8000-000000000009'::uuid, 5::smallint, 'E', 'a – a – à.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000009'::uuid)
on conflict (id) do nothing;

-- Q11 - raciocinio-logico-matematica (Sistemas de equações) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000011'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Sistemas de equações',
  'FCC',
  2023,
  11,
  'Um setor administrativo recebeu 150 caixas de equipamentos que serão distribuídas para três grupos de funcionários. O primeiro grupo deverá receber 30 caixas a menos do que o segundo grupo e o terceiro grupo a metade do que vai receber o segundo. O número de caixas que serão recebidas pelo primeiro e o terceiro grupos juntos é:',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000001101'::uuid, 'ba000000-0000-4000-8000-000000000011'::uuid, 1::smallint, 'A', '78'),
    ('bb000000-0000-4000-8000-000000001102'::uuid, 'ba000000-0000-4000-8000-000000000011'::uuid, 2::smallint, 'B', '52'),
    ('bb000000-0000-4000-8000-000000001103'::uuid, 'ba000000-0000-4000-8000-000000000011'::uuid, 3::smallint, 'C', '44'),
    ('bb000000-0000-4000-8000-000000001104'::uuid, 'ba000000-0000-4000-8000-000000000011'::uuid, 4::smallint, 'D', '80'),
    ('bb000000-0000-4000-8000-000000001105'::uuid, 'ba000000-0000-4000-8000-000000000011'::uuid, 5::smallint, 'E', '96')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000011'::uuid)
on conflict (id) do nothing;

-- Q12 - raciocinio-logico-matematica (Sistemas de equações) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000012'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Sistemas de equações',
  'FCC',
  2023,
  12,
  'Em um fornecedor de uniformes, três camisas e duas calças custam, juntas, R$ 455,00, e um conjunto de calça e camisa do mesmo tipo custa R$ 190,00. O preço, em reais, para a compra de duas camisas e uma calça é:',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000001201'::uuid, 'ba000000-0000-4000-8000-000000000012'::uuid, 1::smallint, 'A', '215'),
    ('bb000000-0000-4000-8000-000000001202'::uuid, 'ba000000-0000-4000-8000-000000000012'::uuid, 2::smallint, 'B', '240'),
    ('bb000000-0000-4000-8000-000000001203'::uuid, 'ba000000-0000-4000-8000-000000000012'::uuid, 3::smallint, 'C', '265'),
    ('bb000000-0000-4000-8000-000000001204'::uuid, 'ba000000-0000-4000-8000-000000000012'::uuid, 4::smallint, 'D', '280'),
    ('bb000000-0000-4000-8000-000000001205'::uuid, 'ba000000-0000-4000-8000-000000000012'::uuid, 5::smallint, 'E', '305')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000012'::uuid)
on conflict (id) do nothing;

-- Q14 - raciocinio-logico-matematica (Análise combinatória) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000014'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Análise combinatória',
  'FCC',
  2023,
  14,
  'Placas para identificação de veículos deverão conter 4 letras distintas. Se escolhermos as letras X, Y, Z e W, o número de placas distintas que poderão ser produzidas é',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000001401'::uuid, 'ba000000-0000-4000-8000-000000000014'::uuid, 1::smallint, 'A', '36'),
    ('bb000000-0000-4000-8000-000000001402'::uuid, 'ba000000-0000-4000-8000-000000000014'::uuid, 2::smallint, 'B', '24'),
    ('bb000000-0000-4000-8000-000000001403'::uuid, 'ba000000-0000-4000-8000-000000000014'::uuid, 3::smallint, 'C', '20'),
    ('bb000000-0000-4000-8000-000000001404'::uuid, 'ba000000-0000-4000-8000-000000000014'::uuid, 4::smallint, 'D', '16'),
    ('bb000000-0000-4000-8000-000000001405'::uuid, 'ba000000-0000-4000-8000-000000000014'::uuid, 5::smallint, 'E', '12')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000014'::uuid)
on conflict (id) do nothing;

-- Q15 - raciocinio-logico-matematica (Equações polinomiais) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000015'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Equações polinomiais',
  'FCC',
  2023,
  15,
  'A soma das raízes da equação x (x − 1) . (x + 3) . (x² + 16) = 0 é',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000001501'::uuid, 'ba000000-0000-4000-8000-000000000015'::uuid, 1::smallint, 'A', '−2'),
    ('bb000000-0000-4000-8000-000000001502'::uuid, 'ba000000-0000-4000-8000-000000000015'::uuid, 2::smallint, 'B', '2'),
    ('bb000000-0000-4000-8000-000000001503'::uuid, 'ba000000-0000-4000-8000-000000000015'::uuid, 3::smallint, 'C', '0'),
    ('bb000000-0000-4000-8000-000000001504'::uuid, 'ba000000-0000-4000-8000-000000000015'::uuid, 4::smallint, 'D', '4'),
    ('bb000000-0000-4000-8000-000000001505'::uuid, 'ba000000-0000-4000-8000-000000000015'::uuid, 5::smallint, 'E', '16')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000015'::uuid)
on conflict (id) do nothing;

-- Q16 - raciocinio-logico-matematica (Trigonometria) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000016'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Trigonometria',
  'FCC',
  2023,
  16,
  'Uma rampa será construída para acesso ao primeiro andar de uma construção, que está a 2,5 m de altura em relação ao nível do terreno. Decidiu-se que a inclinação da rampa deve ser de 30° em relação ao nível do térreo. O comprimento dessa rampa será',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000001601'::uuid, 'ba000000-0000-4000-8000-000000000016'::uuid, 1::smallint, 'A', '2 m'),
    ('bb000000-0000-4000-8000-000000001602'::uuid, 'ba000000-0000-4000-8000-000000000016'::uuid, 2::smallint, 'B', '3,5 m'),
    ('bb000000-0000-4000-8000-000000001603'::uuid, 'ba000000-0000-4000-8000-000000000016'::uuid, 3::smallint, 'C', '4 m'),
    ('bb000000-0000-4000-8000-000000001604'::uuid, 'ba000000-0000-4000-8000-000000000016'::uuid, 4::smallint, 'D', '4,5 m'),
    ('bb000000-0000-4000-8000-000000001605'::uuid, 'ba000000-0000-4000-8000-000000000016'::uuid, 5::smallint, 'E', '5 m')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000016'::uuid)
on conflict (id) do nothing;

-- Q18 - raciocinio-logico-matematica (Geometria espacial) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000018'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Geometria espacial',
  'FCC',
  2023,
  18,
  'O comprimento da aresta de um cubo é igual ao comprimento do lado do quadrado que é base de uma pirâmide quadrangular. A medida da altura da pirâmide é o dobro do comprimento do lado de sua base. A razão entre o volume do cubo e o volume da pirâmide é:',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000001801'::uuid, 'ba000000-0000-4000-8000-000000000018'::uuid, 1::smallint, 'A', '3'),
    ('bb000000-0000-4000-8000-000000001802'::uuid, 'ba000000-0000-4000-8000-000000000018'::uuid, 2::smallint, 'B', '2'),
    ('bb000000-0000-4000-8000-000000001803'::uuid, 'ba000000-0000-4000-8000-000000000018'::uuid, 3::smallint, 'C', '3/2'),
    ('bb000000-0000-4000-8000-000000001804'::uuid, 'ba000000-0000-4000-8000-000000000018'::uuid, 4::smallint, 'D', '4/3'),
    ('bb000000-0000-4000-8000-000000001805'::uuid, 'ba000000-0000-4000-8000-000000000018'::uuid, 5::smallint, 'E', '5/2')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000018'::uuid)
on conflict (id) do nothing;

-- Q19 - historia (Brasil Colônia) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000019'::uuid,
  (select id from public.materias where slug = 'historia'),
  'Brasil Colônia',
  'FCC',
  2023,
  19,
  'No início da colonização portuguesa no Brasil, o emprego do sistema de Capitanias Hereditárias teve como objetivo',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000001901'::uuid, 'ba000000-0000-4000-8000-000000000019'::uuid, 1::smallint, 'A', 'incentivar o povoamento, por meio da distribuição de lotes de terras restritos à faixa litorânea que ainda permaneciam como sendo de propriedade e administração do rei, mas podiam ser explorados economicamente pelos donatários e por seus herdeiros.'),
    ('bb000000-0000-4000-8000-000000001902'::uuid, 'ba000000-0000-4000-8000-000000000019'::uuid, 2::smallint, 'B', 'acelerar a ocupação de uma região que se estendia do litoral atlântico ao Meridiano de Tordesilhas, por meio da doação de terras a homens de posses, que pudessem desenvolvê-las com recursos próprios, mediante o pagamento de tributos.'),
    ('bb000000-0000-4000-8000-000000001903'::uuid, 'ba000000-0000-4000-8000-000000000019'::uuid, 3::smallint, 'C', 'promover o desenvolvimento de uma vasta região do território a partir de um experimento inédito, ainda não empregado pela Coroa em suas colônias, e que se mostrou ineficiente, pois diversas capitanias fracassaram.'),
    ('bb000000-0000-4000-8000-000000001904'::uuid, 'ba000000-0000-4000-8000-000000000019'::uuid, 4::smallint, 'D', 'assegurar a participação direta de nobres e burgueses ligados à Coroa portuguesa no esforço de colonização, tarefa que resultou, nas catorze capitanias regulamentadas, na instalação de vilas e sesmarias voltadas ao cultivo da cana.'),
    ('bb000000-0000-4000-8000-000000001905'::uuid, 'ba000000-0000-4000-8000-000000000019'::uuid, 5::smallint, 'E', 'atrair investidores de diversas nacionalidades, que tivessem capital para empregar na colonização, adquirindo escravizados e se comprometendo, mediante um contrato assinado com a Coroa Portuguesa e com a Igreja Católica, a empregar as leis portuguesas e a catequizar índios e escravizados.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000019'::uuid)
on conflict (id) do nothing;

-- Q20 - historia (República Velha) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000020'::uuid,
  (select id from public.materias where slug = 'historia'),
  'República Velha',
  'FCC',
  2023,
  20,
  'O surgimento da Coluna Prestes se deu no contexto',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000002001'::uuid, 'ba000000-0000-4000-8000-000000000020'::uuid, 1::smallint, 'A', 'da expansão do movimento tenentista, principalmente nos estados do Sul e do atual Sudeste, e das reivindicações por uma ampla reforma política que assegurasse, entre várias demandas sociais e políticas, o voto secreto, o acesso ao ensino primário e o fim do poder das oligarquias.'),
    ('bb000000-0000-4000-8000-000000002002'::uuid, 'ba000000-0000-4000-8000-000000000020'::uuid, 2::smallint, 'B', 'da insatisfação de parte dos militares com a chamada República Velha, em virtude do poder abusivo exercido por determinadas oligarquias regionais, exigindo, como solução, um golpe militar e uma restruturação do sistema de governo de partido único, por meio da qual as Forças Armadas passariam a ter especial influência sobre o Poder Executivo.'),
    ('bb000000-0000-4000-8000-000000002003'::uuid, 'ba000000-0000-4000-8000-000000000020'::uuid, 3::smallint, 'C', 'da chamada Revolução de 30, sob a liderança de Getúlio Vargas, que decidiu pela criação da Coluna a fim de ocupar a capital do país e enfrentar a cúpula do Exército e os movimentos conservadores, como os integralistas, que apoiavam a chamada política do café com leite.'),
    ('bb000000-0000-4000-8000-000000002004'::uuid, 'ba000000-0000-4000-8000-000000000020'::uuid, 4::smallint, 'D', 'da influência das ideias marxistas entre os jovens militares brasileiros que, insatisfeitos com o governo autoritário de Artur Bernardes, se reuniram, nos anos 1920, sob a liderança do comunista Luís Carlos Prestes e formaram uma coluna com aspirações revolucionárias.'),
    ('bb000000-0000-4000-8000-000000002005'::uuid, 'ba000000-0000-4000-8000-000000000020'::uuid, 5::smallint, 'E', 'de crescimento da oposição popular e da imprensa ao governo, dadas as evidências de práticas antidemocráticas, como o voto de cabresto e a concessão de privilégios econômicos às oligarquias cafeeiras, fatores que resultaram em uma ampla frente popular armada, composta majoritariamente por camponeses, que contou com a preparação militar dos tenentes.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000020'::uuid)
on conflict (id) do nothing;

-- Q21 - historia (Período Regencial) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000021'::uuid,
  (select id from public.materias where slug = 'historia'),
  'Período Regencial',
  'FCC',
  2023,
  21,
  'A Sabinada foi uma revolta que eclodiu em Salvador e',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000002101'::uuid, 'ba000000-0000-4000-8000-000000000021'::uuid, 1::smallint, 'A', 'teve entre seus líderes o médico Francisco Sabino e o advogado João Carneiro da Silva que, inspirados pela Conjuração Baiana e pela Revolta dos Malês, haviam se tornado defensores da autonomia provincial e do fim da escravidão.'),
    ('bb000000-0000-4000-8000-000000002102'::uuid, 'ba000000-0000-4000-8000-000000000021'::uuid, 2::smallint, 'B', 'foi duramente reprimida após alguns meses de sublevação em função do parco apoio recebido, tanto das camadas médias, como dos grandes proprietários de terras, sendo seus líderes condenados ao degredo, na África.'),
    ('bb000000-0000-4000-8000-000000002103'::uuid, 'ba000000-0000-4000-8000-000000000021'::uuid, 3::smallint, 'C', 'ocorreu logo após a abdicação de Pedro I ao trono, em defesa da proclamação da República, uma vez que o poder estava acéfalo e o regime monárquico, desde a independência, vinha sendo duramente combatido na Bahia.'),
    ('bb000000-0000-4000-8000-000000002104'::uuid, 'ba000000-0000-4000-8000-000000000021'::uuid, 4::smallint, 'D', 'defendia a separação da Bahia e que esta se constituísse em uma república independente e transitória, enquanto D. Pedro II não atingisse a maioridade, dado o grande descontentamento com a situação econômica e com o governo regencial.'),
    ('bb000000-0000-4000-8000-000000002105'::uuid, 'ba000000-0000-4000-8000-000000000021'::uuid, 5::smallint, 'E', 'se contrapôs às medidas promulgadas pela Regência Trina, que reforçou o centralismo político, e principalmente contra o recrutamento de cidadãos baianos para a Guarda nacional, a fim de lutarem contra os separatistas do Sul.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000021'::uuid)
on conflict (id) do nothing;

-- Q22 - historia (Era Vargas) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000022'::uuid,
  (select id from public.materias where slug = 'historia'),
  'Era Vargas',
  'FCC',
  2023,
  22,
  'O período conhecido como Estado Novo, durante a Era Vargas, foi marcado',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000002201'::uuid, 'ba000000-0000-4000-8000-000000000022'::uuid, 1::smallint, 'A', 'pelo anticomunismo e pela perseguição aos opositores mediante a atuação do DOPS, Departamento de Ordem Política e Social, organismo criado pelo Estado Novo, por meio da Lei de Segurança Nacional.'),
    ('bb000000-0000-4000-8000-000000002202'::uuid, 'ba000000-0000-4000-8000-000000000022'::uuid, 2::smallint, 'B', 'por uma nova constituição de caráter autoritário e pelas ações de propaganda ideológica e censura promovidas pelo Departamento de Imprensa e Propaganda, criado no início desse período.'),
    ('bb000000-0000-4000-8000-000000002203'::uuid, 'ba000000-0000-4000-8000-000000000022'::uuid, 3::smallint, 'C', 'pela aliança inicial com os países do Eixo, quando irrompeu a Segunda Guerra Mundial, até o rompimento com estes e a adesão aos Aliados, sob pressão norte-americana, no último ano desse conflito.'),
    ('bb000000-0000-4000-8000-000000002204'::uuid, 'ba000000-0000-4000-8000-000000000022'::uuid, 4::smallint, 'D', 'pela criação de um partido situacionista liderado por Getúlio Vargas, que comandava o Estado Brasileiro junto com uma Câmara Corporativa por ele indicada.'),
    ('bb000000-0000-4000-8000-000000002205'::uuid, 'ba000000-0000-4000-8000-000000000022'::uuid, 5::smallint, 'E', 'pela tentativa de levante comunista no início deste período e pelo apoio dos integralistas liderados por Vargas na repressão à esquerda.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000022'::uuid)
on conflict (id) do nothing;

-- Q23 - historia (Escravidão no Brasil) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000023'::uuid,
  (select id from public.materias where slug = 'historia'),
  'Escravidão no Brasil',
  'FCC',
  2023,
  23,
  'A escravidão no Brasil',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000002301'::uuid, 'ba000000-0000-4000-8000-000000000023'::uuid, 1::smallint, 'A', 'perdurou desde o início da colonização portuguesa até o começo do período republicano, sendo o Brasil um dos últimos países a abolir a escravidão, que atingiu a cifra de milhares de africanos e afrodescendentes escravizados.'),
    ('bb000000-0000-4000-8000-000000002302'::uuid, 'ba000000-0000-4000-8000-000000000023'::uuid, 2::smallint, 'B', 'vigorou sob o amparo de uma legislação permanente, conhecida como Código Negro, que assegurou, durante o período colonial e imperial, o tráfico negreiro e amplos direitos dos proprietários sobre os escravizados, sendo toda essa legislação revogada, de uma vez, com a Lei Áurea.'),
    ('bb000000-0000-4000-8000-000000002303'::uuid, 'ba000000-0000-4000-8000-000000000023'::uuid, 3::smallint, 'C', 'foi marcada pela submissão, por meio da força, de indígenas nativos no início do período colonial e, a partir da segunda metade do século XVI, pela importação de uma grande massa de africanos escravizados, estes últimos frequentemente explorados também nas propriedades da Igreja Católica.'),
    ('bb000000-0000-4000-8000-000000002304'::uuid, 'ba000000-0000-4000-8000-000000000023'::uuid, 4::smallint, 'D', 'rendeu enormes lucros para a Companhia das Índias Ocidentais, empresa criada em Portugal e que detinha o monopólio do tráfico negreiro nos entrepostos portugueses da África.'),
    ('bb000000-0000-4000-8000-000000002305'::uuid, 'ba000000-0000-4000-8000-000000000023'::uuid, 5::smallint, 'E', 'foi empregada desde o início da colonização, utilizando-se exclusivamente de mão de obra africana, como forma de preservar os indígenas do trabalho forçado, uma vez que os povos nativos eram considerados súditos da Coroa Portuguesa e aptos à catequese.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000023'::uuid)
on conflict (id) do nothing;

-- Q24 - historia (Independência do Brasil) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000024'::uuid,
  (select id from public.materias where slug = 'historia'),
  'Independência do Brasil',
  'FCC',
  2023,
  24,
  'A Independência do Brasil foi fruto de um processo histórico permeado por fatores externos e internos importantes. São exemplos de um fator externo e um fator interno que impactaram na relação entre Portugal e Brasil, respectivamente,',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000002401'::uuid, 'ba000000-0000-4000-8000-000000000024'::uuid, 1::smallint, 'A', 'as Cortes de Cádiz, que obrigaram o pronto retorno de Dom João VI a Portugal, e a circulação de ideias liberais e republicanas na imprensa das principais províncias brasileiras.'),
    ('bb000000-0000-4000-8000-000000002402'::uuid, 'ba000000-0000-4000-8000-000000000024'::uuid, 2::smallint, 'B', 'a leva de independências ocorrida na América Hispânica, na década anterior, e as manifestações urbanas contra os privilégios da Coroa Portuguesa nos anos 1820, como a Noite das Garrafadas.'),
    ('bb000000-0000-4000-8000-000000002403'::uuid, 'ba000000-0000-4000-8000-000000000024'::uuid, 3::smallint, 'C', 'a crise política interna de Portugal, devido à invasão de Napoleão, e a pressão popular provocada pelo assassinato de Líbero Badaró, jornalista militante da causa independentista.'),
    ('bb000000-0000-4000-8000-000000002404'::uuid, 'ba000000-0000-4000-8000-000000000024'::uuid, 4::smallint, 'D', 'o aumento da exploração colonial devido à situação econômica de Portugal após ações de combate, por parte da Inglaterra, ao tráfico negreiro por meio da lei conhecida como Bill Aberdeen, e a criação das Juntas Provisórias nas províncias.'),
    ('bb000000-0000-4000-8000-000000002405'::uuid, 'ba000000-0000-4000-8000-000000000024'::uuid, 5::smallint, 'E', 'a Revolução Liberal do Porto e o crescimento de mobilizações pela independência em várias regiões da América portuguesa, que demonstravam grande descontentamento por parte das elites locais.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000024'::uuid)
on conflict (id) do nothing;

-- Q25 - historia (Período Regencial) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000025'::uuid,
  (select id from public.materias where slug = 'historia'),
  'Período Regencial',
  'FCC',
  2023,
  25,
  'Considere as afirmações sobre a Revolta dos Malês, ocorrida em Salvador.
I. Essa revolta contou com ampla participação de escravizados africanos e afrodescendentes, de diferentes procedências e crenças, que se insubordinaram em função de sua condição de vida.
II. O termo malê provém de uma palavra de origem iorubá que significa muçulmano, e os escravizados que professavam essa crença lideraram o levante.
III. A revolta ocorreu durante o Primeiro Reinado e foi reprimida com extrema violência pelo Imperador, sendo derrotada em cerca de 24 horas, graças a uma denúncia notificando o planejamento da insurreição.
IV. Irmandades de negros, a Igreja católica e profissionais liberais simpáticos à abolição apoiaram essa revolta, que se valeu da estratégia de provocar alguns incêndios para distrair a atenção das forças de segurança.
São corretas APENAS as afirmações',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000002501'::uuid, 'ba000000-0000-4000-8000-000000000025'::uuid, 1::smallint, 'A', 'I e II.'),
    ('bb000000-0000-4000-8000-000000002502'::uuid, 'ba000000-0000-4000-8000-000000000025'::uuid, 2::smallint, 'B', 'I e III.'),
    ('bb000000-0000-4000-8000-000000002503'::uuid, 'ba000000-0000-4000-8000-000000000025'::uuid, 3::smallint, 'C', 'I, III e IV.'),
    ('bb000000-0000-4000-8000-000000002504'::uuid, 'ba000000-0000-4000-8000-000000000025'::uuid, 4::smallint, 'D', 'II e IV.'),
    ('bb000000-0000-4000-8000-000000002505'::uuid, 'ba000000-0000-4000-8000-000000000025'::uuid, 5::smallint, 'E', 'II e III.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000025'::uuid)
on conflict (id) do nothing;

-- Q26 - historia (Ditadura Militar e Nova República) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000026'::uuid,
  (select id from public.materias where slug = 'historia'),
  'Ditadura Militar e Nova República',
  'FCC',
  2023,
  26,
  'Dentre os Presidentes do Brasil que tomaram posse entre 1964 e 2019, foram eleitos por meio do voto direto popular, especificamente para esse cargo:',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000002601'::uuid, 'ba000000-0000-4000-8000-000000000026'::uuid, 1::smallint, 'A', 'Tancredo Neves, José Sarney, Itamar Franco, Fernando Collor, Fernando Henrique Cardoso, Luiz Inácio Lula da Silva (em duas eleições consecutivas), Dilma Roussef (em duas eleições consecutivas) e Jair Bolsonaro.'),
    ('bb000000-0000-4000-8000-000000002602'::uuid, 'ba000000-0000-4000-8000-000000000026'::uuid, 2::smallint, 'B', 'Fernando Collor, Fernando Henrique Cardoso (em duas eleições consecutivas), Luiz Inácio Lula da Silva (em duas eleições consecutivas), Dilma Roussef (em duas eleições consecutivas) e Jair Bolsonaro.'),
    ('bb000000-0000-4000-8000-000000002603'::uuid, 'ba000000-0000-4000-8000-000000000026'::uuid, 3::smallint, 'C', 'José Sarney, Fernando Collor, Itamar Franco, Fernando Henrique Cardoso, Luiz Inácio Lula da Silva (em duas eleições consecutivas), Dilma Roussef (em duas eleições consecutivas), Michel Temer, Jair Bolsonaro e Luiz Inácio Lula da Silva.'),
    ('bb000000-0000-4000-8000-000000002604'::uuid, 'ba000000-0000-4000-8000-000000000026'::uuid, 4::smallint, 'D', 'Ulisses Guimarães, Tancredo Neves, Itamar Franco, Fernando Collor, Fernando Henrique Cardoso (em duas eleições consecutivas), Luiz Inácio Lula da Silva (em duas eleições consecutivas), Dilma Roussef e Jair Bolsonaro.'),
    ('bb000000-0000-4000-8000-000000002605'::uuid, 'ba000000-0000-4000-8000-000000000026'::uuid, 5::smallint, 'E', 'João Figueiredo, Tancredo Neves, Fernando Collor, Fernando Henrique Cardoso (em duas eleições consecutivas), Luiz Inácio Lula da Silva (em duas eleições consecutivas), Dilma Roussef e Jair Bolsonaro.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000026'::uuid)
on conflict (id) do nothing;

-- Q27 - geografia (Relevo) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000027'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Relevo',
  'FCC',
  2023,
  27,
  'Leia os dois textos:
I. São as áreas mais baixas e planas do relevo onde predominam os processos de sedimentação, já que recebem sedimentos oriundos de áreas mais elevadas.
II. São áreas de médias e elevadas altitudes; as superfícies são irregulares e os processos de erosão são predominantes. É a forma predominante do relevo brasileiro.
Os textos I e II definem, respectivamente,',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000002701'::uuid, 'ba000000-0000-4000-8000-000000000027'::uuid, 1::smallint, 'A', 'chapadas e planícies.'),
    ('bb000000-0000-4000-8000-000000002702'::uuid, 'ba000000-0000-4000-8000-000000000027'::uuid, 2::smallint, 'B', 'depressões e serras.'),
    ('bb000000-0000-4000-8000-000000002703'::uuid, 'ba000000-0000-4000-8000-000000000027'::uuid, 3::smallint, 'C', 'planícies e planaltos.'),
    ('bb000000-0000-4000-8000-000000002704'::uuid, 'ba000000-0000-4000-8000-000000000027'::uuid, 4::smallint, 'D', 'depressões e tabuleiros.'),
    ('bb000000-0000-4000-8000-000000002705'::uuid, 'ba000000-0000-4000-8000-000000000027'::uuid, 5::smallint, 'E', 'chapadas e serras.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000027'::uuid)
on conflict (id) do nothing;

-- Q28 - geografia (Urbanização) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000028'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Urbanização',
  'FCC',
  2023,
  28,
  'Segundo dados do Instituto Brasileiro de Geografia e Estatística (IBGE), em 1991 existiam 12 cidades com população superior a 1 milhão de habitantes. Em 2020, o número de cidades milionárias chegou a 17. Sobre esse crescimento observado entre 1991 e 2020 é correto afirmar que',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000002801'::uuid, 'ba000000-0000-4000-8000-000000000028'::uuid, 1::smallint, 'A', 'o dinamismo socioeconômico da sociedade brasileira se reflete, principalmente, nas grandes cidades.'),
    ('bb000000-0000-4000-8000-000000002802'::uuid, 'ba000000-0000-4000-8000-000000000028'::uuid, 2::smallint, 'B', 'mais da metade da população brasileira passou a viver concentrada nessas 17 cidades.'),
    ('bb000000-0000-4000-8000-000000002803'::uuid, 'ba000000-0000-4000-8000-000000000028'::uuid, 3::smallint, 'C', 'o forte crescimento vegetativo da população foi o fator responsável pelo crescimento urbano no país.'),
    ('bb000000-0000-4000-8000-000000002804'::uuid, 'ba000000-0000-4000-8000-000000000028'::uuid, 4::smallint, 'D', 'o aumento do número de grandes cidades teve pouca influência sobre as densidades demográficas do país.'),
    ('bb000000-0000-4000-8000-000000002805'::uuid, 'ba000000-0000-4000-8000-000000000028'::uuid, 5::smallint, 'E', 'as regiões Sudeste e Sul, as mais populosas, passaram a concentrar 15 das 17 cidades milionárias do país.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000028'::uuid)
on conflict (id) do nothing;

-- Q30 - geografia (Agricultura) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000030'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Agricultura',
  'FCC',
  2023,
  30,
  'Um levantamento do Instituto Brasileiro de Geografia e Estatística (IBGE), divulgado em 2021, apontou que, entre 2000 e 2018, a Bahia registrou, em números absolutos, o maior crescimento da área agrícola no Nordeste. Segundo o IBGE, durante os 18 anos, o território baiano destinado à agricultura cresceu 87,4%, passando de 16.808 para 31.490 km².
(Disponível em: https://g1.globo.com. Adaptado)

O principal fator responsável pelo crescimento foi a',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000003001'::uuid, 'ba000000-0000-4000-8000-000000000030'::uuid, 1::smallint, 'A', 'introdução do cultivo de grãos no leste baiano.'),
    ('bb000000-0000-4000-8000-000000003002'::uuid, 'ba000000-0000-4000-8000-000000000030'::uuid, 2::smallint, 'B', 'implantação de áreas vinícolas no vale do São Francisco.'),
    ('bb000000-0000-4000-8000-000000003003'::uuid, 'ba000000-0000-4000-8000-000000000030'::uuid, 3::smallint, 'C', 'recuperação de áreas cacaueiras do sul do estado.'),
    ('bb000000-0000-4000-8000-000000003004'::uuid, 'ba000000-0000-4000-8000-000000000030'::uuid, 4::smallint, 'D', 'instalação da pecuária leiteira nas áreas do cerrado.'),
    ('bb000000-0000-4000-8000-000000003005'::uuid, 'ba000000-0000-4000-8000-000000000030'::uuid, 5::smallint, 'E', 'expansão da fronteira agrícola no oeste do estado.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000030'::uuid)
on conflict (id) do nothing;

-- Q31 - geografia (Matriz energética) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000031'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Matriz energética',
  'FCC',
  2023,
  31,
  'Em relação à matriz energética, a fonte de energia mais utilizada no Brasil é:',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000003101'::uuid, 'ba000000-0000-4000-8000-000000000031'::uuid, 1::smallint, 'A', 'Derivados da cana-de-açúcar.'),
    ('bb000000-0000-4000-8000-000000003102'::uuid, 'ba000000-0000-4000-8000-000000000031'::uuid, 2::smallint, 'B', 'Petróleo e seus derivados.'),
    ('bb000000-0000-4000-8000-000000003103'::uuid, 'ba000000-0000-4000-8000-000000000031'::uuid, 3::smallint, 'C', 'Gás natural.'),
    ('bb000000-0000-4000-8000-000000003104'::uuid, 'ba000000-0000-4000-8000-000000000031'::uuid, 4::smallint, 'D', 'Carvão Mineral.'),
    ('bb000000-0000-4000-8000-000000003105'::uuid, 'ba000000-0000-4000-8000-000000000031'::uuid, 5::smallint, 'E', 'Eólica.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000031'::uuid)
on conflict (id) do nothing;

-- Q32 - geografia (Climatologia) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000032'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Climatologia',
  'FCC',
  2023,
  32,
  'As brisas marítimas ou terrestres são correntes de ar que se originam nas regiões costeiras e têm duas direções possíveis: do mar para a areia (durante o dia) e da areia para o mar (à noite). (Disponível em: http://jovemexplorador.iag.usp.br) As duas direções possíveis das brisas ocorrem devido',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000003201'::uuid, 'ba000000-0000-4000-8000-000000000032'::uuid, 1::smallint, 'A', 'às extensas barreiras de corais do litoral brasileiro, que afetam a dinâmica dos ventos e das marés.'),
    ('bb000000-0000-4000-8000-000000003202'::uuid, 'ba000000-0000-4000-8000-000000000032'::uuid, 2::smallint, 'B', 'ao elevado desmatamento da Mata Atlântica gerado no processo de urbanização brasileira.'),
    ('bb000000-0000-4000-8000-000000003203'::uuid, 'ba000000-0000-4000-8000-000000000032'::uuid, 3::smallint, 'C', 'às diferenças de temperaturas entre a superfície terrestre e a superfície aquática.'),
    ('bb000000-0000-4000-8000-000000003204'::uuid, 'ba000000-0000-4000-8000-000000000032'::uuid, 4::smallint, 'D', 'à proximidade do território brasileiro com a Zona de Convergência Intertropical.'),
    ('bb000000-0000-4000-8000-000000003205'::uuid, 'ba000000-0000-4000-8000-000000000032'::uuid, 5::smallint, 'E', 'ao fato de o Brasil estar localizado à oeste do Meridiano de Greenwich e ser atravessado pelo Trópico de Capricórnio.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000032'::uuid)
on conflict (id) do nothing;

-- Q33 - geografia (Biomas) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000033'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Biomas',
  'FCC',
  2023,
  33,
  'Os dois textos descrevem problemas ambientais em biomas brasileiros.
I. A agricultura, especialmente a cultura da soja, do milho e de vários cereais, assim como a pecuária têm sido responsáveis pela rápida devastação desse bioma. Estima-se que mais da metade de área originalmente ocupada pelo bioma já foi transformada para uso humano, num ritmo elevado de destruição.
II. O difícil acesso à região protegeu-a de um grande impacto humano. Os maiores problemas são a pesca e caça predatória, o tráfico de animais silvestres e a poluição das águas dos rios que desaguam na região.
Os textos fazem referência, respectivamente, aos biomas',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000003301'::uuid, 'ba000000-0000-4000-8000-000000000033'::uuid, 1::smallint, 'A', 'Cerrado e Pantanal.'),
    ('bb000000-0000-4000-8000-000000003302'::uuid, 'ba000000-0000-4000-8000-000000000033'::uuid, 2::smallint, 'B', 'Mata Atlântica e Floresta Amazônica.'),
    ('bb000000-0000-4000-8000-000000003303'::uuid, 'ba000000-0000-4000-8000-000000000033'::uuid, 3::smallint, 'C', 'Caatinga e Campos Sulinos.'),
    ('bb000000-0000-4000-8000-000000003304'::uuid, 'ba000000-0000-4000-8000-000000000033'::uuid, 4::smallint, 'D', 'Pantanal e Mata Atlântica.'),
    ('bb000000-0000-4000-8000-000000003305'::uuid, 'ba000000-0000-4000-8000-000000000033'::uuid, 5::smallint, 'E', 'Floresta Amazônica e Cerrado.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000033'::uuid)
on conflict (id) do nothing;

-- Q34 - geografia (Clima) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000034'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Clima',
  'FCC',
  2023,
  34,
  'Refere-se ao clima Tropical Semiárido quente o que se encontra em:',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000003401'::uuid, 'ba000000-0000-4000-8000-000000000034'::uuid, 1::smallint, 'A', 'Caracteriza-se por apresentar temperatura média do mês mais frio sempre superior a 18 °C, apresentando uma estação seca de pequena duração que é compensada pelos totais elevados de precipitação.'),
    ('bb000000-0000-4000-8000-000000003402'::uuid, 'ba000000-0000-4000-8000-000000000034'::uuid, 2::smallint, 'B', 'Chuvas uniformemente distribuídas, sem estação seca, e a temperatura média do mês mais quente não chega a 22 °C. Precipitação de 1.100 a 2.000 mm.'),
    ('bb000000-0000-4000-8000-000000003403'::uuid, 'ba000000-0000-4000-8000-000000000034'::uuid, 3::smallint, 'C', 'O total das chuvas do mês mais seco é superior a 60 mm, com precipitações maiores de março a agosto, ultrapassando o total de 1.500 mm anuais. Nos meses mais quentes (janeiro e fevereiro) a temperatura é de 24 a 25 °C.'),
    ('bb000000-0000-4000-8000-000000003404'::uuid, 'ba000000-0000-4000-8000-000000000034'::uuid, 4::smallint, 'D', 'É caracterizado por escassez de chuvas e grande irregularidade em sua distribuição, baixa nebulosidade, índices elevados de evaporação e temperaturas médias elevadas.'),
    ('bb000000-0000-4000-8000-000000003405'::uuid, 'ba000000-0000-4000-8000-000000000034'::uuid, 5::smallint, 'E', 'Apresenta estação chuvosa no verão e nítida estação seca no inverno. A temperatura média do mês mais frio é superior a 18 °C. As precipitações são superiores a 750 mm anuais, atingindo 1800 mm.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000034'::uuid)
on conflict (id) do nothing;

-- Q35 - atualidades (Tecnologia e sociedade) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000035'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Tecnologia e sociedade',
  'FCC',
  2023,
  35,
  'Leia a notícia:
Robin West tem 17 anos de idade e é uma pessoa diferente das demais − ela não tem um smartphone (telefone inteligente). Em vez de rolar a tela em aplicativos como TikTok e Instagram o dia inteiro, ela usa o chamado “telefone burro”.
(Disponível em: https://www.bbc.com)

Sobre o “telefone burro” é correto afirmar:',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000003501'::uuid, 'ba000000-0000-4000-8000-000000000035'::uuid, 1::smallint, 'A', 'Foi projetado para aprimorar o uso do e-mail como comunicação oficial no mundo do trabalho.'),
    ('bb000000-0000-4000-8000-000000003502'::uuid, 'ba000000-0000-4000-8000-000000000035'::uuid, 2::smallint, 'B', 'Contém apenas a função de efetuar e receber ligações, tanto nacionais como internacionais.'),
    ('bb000000-0000-4000-8000-000000003503'::uuid, 'ba000000-0000-4000-8000-000000000035'::uuid, 3::smallint, 'C', 'É aparelho similar a alguns dos primeiros telefones celulares do final da década de 1990.'),
    ('bb000000-0000-4000-8000-000000003504'::uuid, 'ba000000-0000-4000-8000-000000000035'::uuid, 4::smallint, 'D', 'É obrigatório para reuniões e chamadas de vídeo embora não possa receber mensagens por SMS.'),
    ('bb000000-0000-4000-8000-000000003505'::uuid, 'ba000000-0000-4000-8000-000000000035'::uuid, 5::smallint, 'E', 'Funciona apenas para recebimento e compartilhamento de notícias publicadas em agências institucionais.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000035'::uuid)
on conflict (id) do nothing;

-- Q36 - atualidades (Cultura) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000036'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Cultura',
  'FCC',
  2023,
  36,
  'Um dia histórico para o mundo da música. A cantora conquistou o Grammy Latino de “Melhor Álbum de Música Popular Brasileira” nesta quinta-feira (17.11) e se tornou a primeira artista assumidamente trans a levar esse prêmio. Ao ter seu nome revelado na cerimônia, que acontece em Las Vegas, todos os convidados a aplaudiram de pé.
(Disponível em: https://cultura.uol.com.br)

A notícia trata do prêmio dado à cantora',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000003601'::uuid, 'ba000000-0000-4000-8000-000000000036'::uuid, 1::smallint, 'A', 'Pabllo Vittar.'),
    ('bb000000-0000-4000-8000-000000003602'::uuid, 'ba000000-0000-4000-8000-000000000036'::uuid, 2::smallint, 'B', 'Liniker.'),
    ('bb000000-0000-4000-8000-000000003603'::uuid, 'ba000000-0000-4000-8000-000000000036'::uuid, 3::smallint, 'C', 'Linn da Quebrada.'),
    ('bb000000-0000-4000-8000-000000003604'::uuid, 'ba000000-0000-4000-8000-000000000036'::uuid, 4::smallint, 'D', 'Aretuza Lovi.'),
    ('bb000000-0000-4000-8000-000000003605'::uuid, 'ba000000-0000-4000-8000-000000000036'::uuid, 5::smallint, 'E', 'Gloria Groove.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000036'::uuid)
on conflict (id) do nothing;

-- Q37 - atualidades (Tecnologia e redes sociais) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000037'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Tecnologia e redes sociais',
  'FCC',
  2023,
  37,
  'Recentemente o empresário Elon Musk comprou a rede social Twitter, uma das plataformas de comunicação mais acessadas no planeta. Uma das primeiras ações do novo proprietário foi a',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000003701'::uuid, 'ba000000-0000-4000-8000-000000000037'::uuid, 1::smallint, 'A', 'proibição de manifestações político-partidárias na plataforma em anos de eleições nacionais.'),
    ('bb000000-0000-4000-8000-000000003702'::uuid, 'ba000000-0000-4000-8000-000000000037'::uuid, 2::smallint, 'B', 'mudança da sede do Twitter, de São Francisco, nos Estados Unidos, para Londres, na Inglaterra.'),
    ('bb000000-0000-4000-8000-000000003703'::uuid, 'ba000000-0000-4000-8000-000000000037'::uuid, 3::smallint, 'C', 'criação de uma nova rede social, a partir da fusão do Twitter com o Instagram e o Facebook.'),
    ('bb000000-0000-4000-8000-000000003704'::uuid, 'ba000000-0000-4000-8000-000000000037'::uuid, 4::smallint, 'D', 'demissão de boa parte dos funcionários, incluindo vários executivos do alto escalão.'),
    ('bb000000-0000-4000-8000-000000003705'::uuid, 'ba000000-0000-4000-8000-000000000037'::uuid, 5::smallint, 'E', 'liberação de postagens que fazem apologia a crimes de ódio, desde que devidamente identificadas.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000037'::uuid)
on conflict (id) do nothing;

-- Q38 - atualidades (Esportes) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000038'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Esportes',
  'FCC',
  2023,
  38,
  'Apesar de ser um evento que abarca diversos países e culturas do planeta, a Copa do Mundo de Futebol Masculino de 2022, realizada no Catar, tem gerado polêmicas entre jogadores e organização do torneio. Uma das principais polêmicas se refere',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000003801'::uuid, 'ba000000-0000-4000-8000-000000000038'::uuid, 1::smallint, 'A', 'à liberação de roupas e hábitos de consumo ocidentais em um país com costumes distintos como o Catar.'),
    ('bb000000-0000-4000-8000-000000003802'::uuid, 'ba000000-0000-4000-8000-000000000038'::uuid, 2::smallint, 'B', 'às manifestações de ex-colônias europeias que reivindicam reparação histórica pela exploração ocorrida.'),
    ('bb000000-0000-4000-8000-000000003803'::uuid, 'ba000000-0000-4000-8000-000000000038'::uuid, 3::smallint, 'C', 'aos pedidos por equiparação salarial de jogadores profissionais em todas as ligas do planeta.'),
    ('bb000000-0000-4000-8000-000000003804'::uuid, 'ba000000-0000-4000-8000-000000000038'::uuid, 4::smallint, 'D', 'às reclamações sobre patrocinadores que não seguem padrões internacionais de condições e leis trabalhistas.'),
    ('bb000000-0000-4000-8000-000000003805'::uuid, 'ba000000-0000-4000-8000-000000000038'::uuid, 5::smallint, 'E', 'à proibição do uso do símbolo One Love em uniformes ou braçadeiras dos capitães de equipes.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000038'::uuid)
on conflict (id) do nothing;

-- Q39 - atualidades (Cultura) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000039'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Cultura',
  'FCC',
  2023,
  39,
  'O Parque de Exposições, em Salvador, será palco do evento, considerado o maior festival de cultura negra do mundo. Para os organizadores, esta segunda edição tem um ‘gosto de primeira vez’, já que será 100% presencial na cidade mais negra fora da África, a capital baiana, Salvador.
(Disponível em: https://www.cnnbrasil.com.br)

A notícia anuncia a realização do evento:',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000003901'::uuid, 'ba000000-0000-4000-8000-000000000039'::uuid, 1::smallint, 'A', 'Samba do Nordeste.'),
    ('bb000000-0000-4000-8000-000000003902'::uuid, 'ba000000-0000-4000-8000-000000000039'::uuid, 2::smallint, 'B', 'Carnaval na Primavera.'),
    ('bb000000-0000-4000-8000-000000003903'::uuid, 'ba000000-0000-4000-8000-000000000039'::uuid, 3::smallint, 'C', 'Afropunk Bahia.'),
    ('bb000000-0000-4000-8000-000000003904'::uuid, 'ba000000-0000-4000-8000-000000000039'::uuid, 4::smallint, 'D', 'Lollapalooza.'),
    ('bb000000-0000-4000-8000-000000003905'::uuid, 'ba000000-0000-4000-8000-000000000039'::uuid, 5::smallint, 'E', 'Rock in Salvador.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000039'::uuid)
on conflict (id) do nothing;

-- Q40 - atualidades (Refugiados) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000040'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Refugiados',
  'FCC',
  2023,
  40,
  'A grave crise humanitária que se abate sobre o país asiático provocou um novo fluxo migratório de afegãos para diversas partes do mundo, inclusive o Brasil, que também tem recebido muitos refugiados.
(Disponível em: https://www12.senado.leg.br)

Em relação à atual situação dos refugiados no planeta, está correto o que se afirma em:',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000004001'::uuid, 'ba000000-0000-4000-8000-000000000040'::uuid, 1::smallint, 'A', 'Pesadas medidas de restrição na Europa têm aumentado o fluxo de refugiados para países emergentes do Sul.'),
    ('bb000000-0000-4000-8000-000000004002'::uuid, 'ba000000-0000-4000-8000-000000000040'::uuid, 2::smallint, 'B', 'Índia e Estados Unidos aparecem como os principais destinos de refugiados oriundos do continente africano.'),
    ('bb000000-0000-4000-8000-000000004003'::uuid, 'ba000000-0000-4000-8000-000000000040'::uuid, 3::smallint, 'C', 'A China tem o maior contingente de evasão de refugiados devido ao alto desemprego e perseguições políticas.'),
    ('bb000000-0000-4000-8000-000000004004'::uuid, 'ba000000-0000-4000-8000-000000000040'::uuid, 4::smallint, 'D', 'O Canadá tem, desde 2020, suas fronteiras abertas para os mexicanos no intuito de estimular o crescimento demográfico canadense.'),
    ('bb000000-0000-4000-8000-000000004005'::uuid, 'ba000000-0000-4000-8000-000000000040'::uuid, 5::smallint, 'E', 'Têm diminuído os movimentos migratórios em nível mundial.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000040'::uuid)
on conflict (id) do nothing;

-- Q41 - atualidades (Economia internacional) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000041'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Economia internacional',
  'FCC',
  2023,
  41,
  'No contexto da globalização o comércio internacional é fundamental para a economia de um país. No caso do Brasil, dois de seus principais parceiros comerciais são',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000004101'::uuid, 'ba000000-0000-4000-8000-000000000041'::uuid, 1::smallint, 'A', 'México e Colômbia.'),
    ('bb000000-0000-4000-8000-000000004102'::uuid, 'ba000000-0000-4000-8000-000000000041'::uuid, 2::smallint, 'B', 'Austrália e Canadá.'),
    ('bb000000-0000-4000-8000-000000004103'::uuid, 'ba000000-0000-4000-8000-000000000041'::uuid, 3::smallint, 'C', 'França e Japão.'),
    ('bb000000-0000-4000-8000-000000004104'::uuid, 'ba000000-0000-4000-8000-000000000041'::uuid, 4::smallint, 'D', 'Argentina e China.'),
    ('bb000000-0000-4000-8000-000000004105'::uuid, 'ba000000-0000-4000-8000-000000000041'::uuid, 5::smallint, 'E', 'Uruguai e África do Sul.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000041'::uuid)
on conflict (id) do nothing;

-- Q42 - atualidades (Saúde e pandemias) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000042'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Saúde e pandemias',
  'FCC',
  2023,
  42,
  'A partir de 2020 teve início a expansão de Covid-19 por todos os continentes. Recentemente, a varíola dos macacos (Monkeypox) passou a ser diagnosticada em diferentes países do mundo. Novas epidemias podem surgir e se difundir. Esta situação ocorre devido',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000004201'::uuid, 'ba000000-0000-4000-8000-000000000042'::uuid, 1::smallint, 'A', 'ao pequeno avanço da medicina, mesmo nos países desenvolvidos.'),
    ('bb000000-0000-4000-8000-000000004202'::uuid, 'ba000000-0000-4000-8000-000000000042'::uuid, 2::smallint, 'B', 'ao grande número de habitantes do mundo, que, atualmente, conta com 8 milhões de pessoas.'),
    ('bb000000-0000-4000-8000-000000004203'::uuid, 'ba000000-0000-4000-8000-000000000042'::uuid, 3::smallint, 'C', 'à deficiente rede de comunicações entre os países mais pobres.'),
    ('bb000000-0000-4000-8000-000000004204'::uuid, 'ba000000-0000-4000-8000-000000000042'::uuid, 4::smallint, 'D', 'às diferenças econômicas, pois a população dos países ricos não é atingida pelas pandemias.'),
    ('bb000000-0000-4000-8000-000000004205'::uuid, 'ba000000-0000-4000-8000-000000000042'::uuid, 5::smallint, 'E', 'à globalização, que facilita a movimentação das pessoas pelo mundo.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000042'::uuid)
on conflict (id) do nothing;

-- Q43 - informatica (LibreOffice Impress) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000043'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'LibreOffice Impress',
  'FCC',
  2023,
  43,
  'Na ferramenta Impress do LibreOffice 7.4.2, em português, para definir o plano de fundo e outras características de todos os slides na apresentação é necessário criar um slide com um conjunto específico de características que atuam como um modelo que é utilizado como o ponto inicial para criar outros slides. Este slide é chamado de',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000004301'::uuid, 'ba000000-0000-4000-8000-000000000043'::uuid, 1::smallint, 'A', 'Design Pattern.'),
    ('bb000000-0000-4000-8000-000000004302'::uuid, 'ba000000-0000-4000-8000-000000000043'::uuid, 2::smallint, 'B', 'Slide Mestre.'),
    ('bb000000-0000-4000-8000-000000004303'::uuid, 'ba000000-0000-4000-8000-000000000043'::uuid, 3::smallint, 'C', 'Frame Default.'),
    ('bb000000-0000-4000-8000-000000004304'::uuid, 'ba000000-0000-4000-8000-000000000043'::uuid, 4::smallint, 'D', 'Head Slide.'),
    ('bb000000-0000-4000-8000-000000004305'::uuid, 'ba000000-0000-4000-8000-000000000043'::uuid, 5::smallint, 'E', 'Slide Base.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000043'::uuid)
on conflict (id) do nothing;

-- Q44 - informatica (LibreOffice Calc) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000044'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'LibreOffice Calc',
  'FCC',
  2023,
  44,
  'Na ferramenta Calc do LibreOffice 7.4.2, em português, um usuário possui na célula A1 os valores 1,2,3,4,5 e deseja separar automaticamente esses números, colocando o número 1 na célula A1, 2 na célula B1, 3 na célula C1, 4 na célula D1 e 5 na célula E1. Após selecionar a célula A1, este usuário conseguirá fazer essa distribuição, a partir de configurações que aparecerão na janela que será exibida após clicar no menu',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000004401'::uuid, 'ba000000-0000-4000-8000-000000000044'::uuid, 1::smallint, 'A', 'Dados e na opção Classificar'),
    ('bb000000-0000-4000-8000-000000004402'::uuid, 'ba000000-0000-4000-8000-000000000044'::uuid, 2::smallint, 'B', 'Ferramentas e na opção Atingir Meta'),
    ('bb000000-0000-4000-8000-000000004403'::uuid, 'ba000000-0000-4000-8000-000000000044'::uuid, 3::smallint, 'C', 'Dados e na opção Texto para colunas...'),
    ('bb000000-0000-4000-8000-000000004404'::uuid, 'ba000000-0000-4000-8000-000000000044'::uuid, 4::smallint, 'D', 'Ferramentas e na opção Fragmentar'),
    ('bb000000-0000-4000-8000-000000004405'::uuid, 'ba000000-0000-4000-8000-000000000044'::uuid, 5::smallint, 'E', 'Editar e na opção Separar valores...')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000044'::uuid)
on conflict (id) do nothing;

-- Q45 - informatica (LibreOffice Writer) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000045'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'LibreOffice Writer',
  'FCC',
  2023,
  45,
  'Na ferramenta Writer do LibreOffice 7.4.2, em português, é possível criar uma lista de elementos dispostos em vários níveis. Após criar uma lista, um usuário escreveu o elemento de primeiro nível em uma linha e pressionou a tecla Enter. Na nova linha, para avançar para o próximo nível (segundo nível) da lista este usuário deverá pressionar',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000004501'::uuid, 'ba000000-0000-4000-8000-000000000045'::uuid, 1::smallint, 'A', 'Shift + Tab.'),
    ('bb000000-0000-4000-8000-000000004502'::uuid, 'ba000000-0000-4000-8000-000000000045'::uuid, 2::smallint, 'B', 'Insert ou Ins.'),
    ('bb000000-0000-4000-8000-000000004503'::uuid, 'ba000000-0000-4000-8000-000000000045'::uuid, 3::smallint, 'C', 'F2.'),
    ('bb000000-0000-4000-8000-000000004504'::uuid, 'ba000000-0000-4000-8000-000000000045'::uuid, 4::smallint, 'D', 'Tab.'),
    ('bb000000-0000-4000-8000-000000004505'::uuid, 'ba000000-0000-4000-8000-000000000045'::uuid, 5::smallint, 'E', 'Alt + Tab.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000045'::uuid)
on conflict (id) do nothing;

-- Q46 - informatica (Windows 10) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000046'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'Windows 10',
  'FCC',
  2023,
  46,
  'Um policial está utilizando um computador com o Windows 10 em português, e, após abrir um software, a janela congelou, indicando que o software parou de responder, mas outros recursos continuam acessíveis. Ao fazer contato com o suporte, foi orientado a encerrar o processo do software na memória, por meio da opção Finalizar Tarefa do Gerenciador de Tarefas do Windows. Rapidamente o policial lembrou-se que o Gerenciador de Tarefas pode ser acessado após',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000004601'::uuid, 'ba000000-0000-4000-8000-000000000046'::uuid, 1::smallint, 'A', 'pressionar simultaneamente a tecla que contém o símbolo do Windows e a tecla T.'),
    ('bb000000-0000-4000-8000-000000004602'::uuid, 'ba000000-0000-4000-8000-000000000046'::uuid, 2::smallint, 'B', 'clicar no botão Iniciar, depois na opção Configurações e, por último, na opção Gerenciador de Processos.'),
    ('bb000000-0000-4000-8000-000000004603'::uuid, 'ba000000-0000-4000-8000-000000000046'::uuid, 3::smallint, 'C', 'pressionar a tecla F11 ou a partir da opção Gerenciador de Processos do Painel de Controle.'),
    ('bb000000-0000-4000-8000-000000004604'::uuid, 'ba000000-0000-4000-8000-000000000046'::uuid, 4::smallint, 'D', 'clicar com o botão direito do mouse no botão Iniciar e depois, com o botão esquerdo do mouse, na opção Gerenciador de Dispositivos.'),
    ('bb000000-0000-4000-8000-000000004605'::uuid, 'ba000000-0000-4000-8000-000000000046'::uuid, 5::smallint, 'E', 'pressionar simultaneamente as teclas CTRL ALT DEL ou CTRL ALT DELETE.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000046'::uuid)
on conflict (id) do nothing;

-- Q47 - informatica (Microsoft Excel) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000047'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'Microsoft Excel',
  'FCC',
  2023,
  47,
  'Utilizando o Excel da suíte de aplicativos do Office 365, em português, um policial precisa dividir a soma do intervalo de células de A3 até A6 pela média do intervalo de células de B3 até B6. Na célula que vai receber o resultado, deve utilizar a fórmula:',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000004701'::uuid, 'ba000000-0000-4000-8000-000000000047'::uuid, 1::smallint, 'A', '=SOMA(A3,A6)/MÉDIA(B3,B6)'),
    ('bb000000-0000-4000-8000-000000004702'::uuid, 'ba000000-0000-4000-8000-000000000047'::uuid, 2::smallint, 'B', '=SOMA(A3:A6)/MÉDIA(B3:B6)'),
    ('bb000000-0000-4000-8000-000000004703'::uuid, 'ba000000-0000-4000-8000-000000000047'::uuid, 3::smallint, 'C', '=SOMA(A3..A6)/MÉDIA(B3..B6)'),
    ('bb000000-0000-4000-8000-000000004704'::uuid, 'ba000000-0000-4000-8000-000000000047'::uuid, 4::smallint, 'D', '=SOMA(A3+A4+A5+A6)/MÉDIA(B3+B4+B5+B6)'),
    ('bb000000-0000-4000-8000-000000004705'::uuid, 'ba000000-0000-4000-8000-000000000047'::uuid, 5::smallint, 'E', '=SOMA(A3;A6)/MÉDIA(B3;B6)')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000047'::uuid)
on conflict (id) do nothing;

-- Q48 - informatica (Linux) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000048'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'Linux',
  'FCC',
  2023,
  48,
  'Para criar, em um terminal Linux, uma pasta chamada polmil, um policial deverá digitar a instrução',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000004801'::uuid, 'ba000000-0000-4000-8000-000000000048'::uuid, 1::smallint, 'A', 'mkdir polmil'),
    ('bb000000-0000-4000-8000-000000004802'::uuid, 'ba000000-0000-4000-8000-000000000048'::uuid, 2::smallint, 'B', 'md polmil'),
    ('bb000000-0000-4000-8000-000000004803'::uuid, 'ba000000-0000-4000-8000-000000000048'::uuid, 3::smallint, 'C', 'create folder polmil'),
    ('bb000000-0000-4000-8000-000000004804'::uuid, 'ba000000-0000-4000-8000-000000000048'::uuid, 4::smallint, 'D', 'cf polmil'),
    ('bb000000-0000-4000-8000-000000004805'::uuid, 'ba000000-0000-4000-8000-000000000048'::uuid, 5::smallint, 'E', 'cd polmil')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000048'::uuid)
on conflict (id) do nothing;

-- Q49 - informatica (Microsoft Word) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000049'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'Microsoft Word',
  'FCC',
  2023,
  49,
  'Imediatamente após salvar um documento no Microsoft Word, um policial pressionou simultaneamente as teclas ALT F4 para',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000004901'::uuid, 'ba000000-0000-4000-8000-000000000049'::uuid, 1::smallint, 'A', 'maximizar a janela do Microsoft Word.'),
    ('bb000000-0000-4000-8000-000000004902'::uuid, 'ba000000-0000-4000-8000-000000000049'::uuid, 2::smallint, 'B', 'alternar para a janela de outra ferramenta aberta.'),
    ('bb000000-0000-4000-8000-000000004903'::uuid, 'ba000000-0000-4000-8000-000000000049'::uuid, 3::smallint, 'C', 'fechar o arquivo e a janela do Microsoft Word.'),
    ('bb000000-0000-4000-8000-000000004904'::uuid, 'ba000000-0000-4000-8000-000000000049'::uuid, 4::smallint, 'D', 'fechar o arquivo, mantendo a janela do Microsoft Word aberta.'),
    ('bb000000-0000-4000-8000-000000004905'::uuid, 'ba000000-0000-4000-8000-000000000049'::uuid, 5::smallint, 'E', 'minimizar a janela do Microsoft Word.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000049'::uuid)
on conflict (id) do nothing;

-- Q50 - informatica (Windows 10) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000050'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'Windows 10',
  'FCC',
  2023,
  50,
  'No prompt de comandos do Windows 10, um policial digitou o comando ipconfig e pressionou a tecla Enter para',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000005001'::uuid, 'ba000000-0000-4000-8000-000000000050'::uuid, 1::smallint, 'A', 'mudar o endereço IP do seu computador.'),
    ('bb000000-0000-4000-8000-000000005002'::uuid, 'ba000000-0000-4000-8000-000000000050'::uuid, 2::smallint, 'B', 'ver o endereço IP do seu computador na rede.'),
    ('bb000000-0000-4000-8000-000000005003'::uuid, 'ba000000-0000-4000-8000-000000000050'::uuid, 3::smallint, 'C', 'renovar o endereço IP do seu computador.'),
    ('bb000000-0000-4000-8000-000000005004'::uuid, 'ba000000-0000-4000-8000-000000000050'::uuid, 4::smallint, 'D', 'conectar seu computador à rede local.'),
    ('bb000000-0000-4000-8000-000000005005'::uuid, 'ba000000-0000-4000-8000-000000000050'::uuid, 5::smallint, 'E', 'obter seu endereço IP público na internet.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000050'::uuid)
on conflict (id) do nothing;

-- Q51 - direito-constitucional (Objetivos fundamentais da República) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000051'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Objetivos fundamentais da República',
  'FCC',
  2023,
  51,
  'Nos termos da Constituição Federal, constitui um dos objetivos fundamentais da República Federativa do Brasil',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000005101'::uuid, 'ba000000-0000-4000-8000-000000000051'::uuid, 1::smallint, 'A', 'erradicar as desigualdades sociais e regionais.'),
    ('bb000000-0000-4000-8000-000000005102'::uuid, 'ba000000-0000-4000-8000-000000000051'::uuid, 2::smallint, 'B', 'reduzir a pobreza e a marginalização.'),
    ('bb000000-0000-4000-8000-000000005103'::uuid, 'ba000000-0000-4000-8000-000000000051'::uuid, 3::smallint, 'C', 'garantir o desenvolvimento nacional e internacional.'),
    ('bb000000-0000-4000-8000-000000005104'::uuid, 'ba000000-0000-4000-8000-000000000051'::uuid, 4::smallint, 'D', 'assegurar a cooperação entre os povos para o progresso da humanidade.'),
    ('bb000000-0000-4000-8000-000000005105'::uuid, 'ba000000-0000-4000-8000-000000000051'::uuid, 5::smallint, 'E', 'construir uma sociedade livre, justa e solidária.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000051'::uuid)
on conflict (id) do nothing;

-- Q52 - direito-constitucional (Segurança pública) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000052'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Segurança pública',
  'FCC',
  2023,
  52,
  'De acordo com a Constituição Federal, são órgãos responsáveis pela segurança pública, dentre outros,',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000005201'::uuid, 'ba000000-0000-4000-8000-000000000052'::uuid, 1::smallint, 'A', 'polícias penais estaduais e municipais e polícia federal.'),
    ('bb000000-0000-4000-8000-000000005202'::uuid, 'ba000000-0000-4000-8000-000000000052'::uuid, 2::smallint, 'B', 'polícias militares e corpos de bombeiros militares.'),
    ('bb000000-0000-4000-8000-000000005203'::uuid, 'ba000000-0000-4000-8000-000000000052'::uuid, 3::smallint, 'C', 'seguranças de empresas privadas e polícia ferroviária federal.'),
    ('bb000000-0000-4000-8000-000000005204'::uuid, 'ba000000-0000-4000-8000-000000000052'::uuid, 4::smallint, 'D', 'polícia ferroviária federal e polícias penais estaduais e municipais.'),
    ('bb000000-0000-4000-8000-000000005205'::uuid, 'ba000000-0000-4000-8000-000000000052'::uuid, 5::smallint, 'E', 'corpos de bombeiros civis e polícias militares.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000052'::uuid)
on conflict (id) do nothing;

-- Q53 - direito-constitucional (Direitos e garantias fundamentais) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000053'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direitos e garantias fundamentais',
  'FCC',
  2023,
  53,
  'Virgulino tem uma dívida civil vencida de R$ 5.000,00 e está com receio de ser preso, caso não faça a respectiva quitação. Após consulta a um advogado, o profissional respondeu a ele que, nos termos da Constituição Federal, é',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000005301'::uuid, 'ba000000-0000-4000-8000-000000000053'::uuid, 1::smallint, 'A', 'vedada a prisão civil por dívida, desde que de valores inferiores a R$ 10.000,00.'),
    ('bb000000-0000-4000-8000-000000005302'::uuid, 'ba000000-0000-4000-8000-000000000053'::uuid, 2::smallint, 'B', 'permitida a prisão civil por dívida, desde que de valores superiores R$ 3.000,00.'),
    ('bb000000-0000-4000-8000-000000005303'::uuid, 'ba000000-0000-4000-8000-000000000053'::uuid, 3::smallint, 'C', 'vedada a prisão civil por dívida, em qualquer hipótese e valor.'),
    ('bb000000-0000-4000-8000-000000005304'::uuid, 'ba000000-0000-4000-8000-000000000053'::uuid, 4::smallint, 'D', 'permitida a prisão civil por dívida, do responsável pelo pagamento de obrigação alimentícia, se o inadimplemento decorre de ato voluntário e inescusável do devedor.'),
    ('bb000000-0000-4000-8000-000000005305'::uuid, 'ba000000-0000-4000-8000-000000000053'::uuid, 5::smallint, 'E', 'permitida a prisão civil por dívida, do responsável pelo pagamento de obrigação alimentícia, ainda que o inadimplemento decorra de ato involuntário e escusável do devedor.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000053'::uuid)
on conflict (id) do nothing;

-- Q54 - direito-constitucional (Administração Pública) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000054'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Administração Pública',
  'FCC',
  2023,
  54,
  'Nos termos da Constituição Federal, a Administração Pública é regida, dentre outros, pelos princípios da',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000005401'::uuid, 'ba000000-0000-4000-8000-000000000054'::uuid, 1::smallint, 'A', 'tipicidade, legalidade e impessoalidade.'),
    ('bb000000-0000-4000-8000-000000005402'::uuid, 'ba000000-0000-4000-8000-000000000054'::uuid, 2::smallint, 'B', 'autoexecutoriedade, moralidade e impessoalidade.'),
    ('bb000000-0000-4000-8000-000000005403'::uuid, 'ba000000-0000-4000-8000-000000000054'::uuid, 3::smallint, 'C', 'moralidade, publicidade e eficiência.'),
    ('bb000000-0000-4000-8000-000000005404'::uuid, 'ba000000-0000-4000-8000-000000000054'::uuid, 4::smallint, 'D', 'eficiência, imperatividade e legalidade.'),
    ('bb000000-0000-4000-8000-000000005405'::uuid, 'ba000000-0000-4000-8000-000000000054'::uuid, 5::smallint, 'E', 'impessoalidade, moralidade e autoexecutoriedade.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000054'::uuid)
on conflict (id) do nothing;

-- Q56 - direitos-humanos (Declaração Universal dos Direitos Humanos) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000056'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Declaração Universal dos Direitos Humanos',
  'FCC',
  2023,
  56,
  'Nos termos da Declaração Universal dos Direitos Humanos, de 1948,',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000005601'::uuid, 'ba000000-0000-4000-8000-000000000056'::uuid, 1::smallint, 'A', 'todo ser humano tem capacidade para gozar os direitos e as liberdades estabelecidos na Declaração, sem distinção, salvo se fundada na condição política, jurídica ou internacional do país ou território a que pertença a pessoa.'),
    ('bb000000-0000-4000-8000-000000005602'::uuid, 'ba000000-0000-4000-8000-000000000056'::uuid, 2::smallint, 'B', 'ninguém será submetido à tortura, nem a tratamento ou castigo cruel, desumano ou degradante, salvo em período de guerra declarada de acordo com as leis de caráter nacional e internacional.'),
    ('bb000000-0000-4000-8000-000000005603'::uuid, 'ba000000-0000-4000-8000-000000000056'::uuid, 3::smallint, 'C', 'todo ser humano, vítima de perseguição, tem o direito de procurar e de gozar asilo em outros países, ainda que a perseguição seja motivada por crimes de direito comum ou por atos contrários aos objetivos e princípios das Nações Unidas.'),
    ('bb000000-0000-4000-8000-000000005604'::uuid, 'ba000000-0000-4000-8000-000000000056'::uuid, 4::smallint, 'D', 'ninguém será mantido em escravidão ou servidão, sendo a escravidão e o tráfico de escravos proibidos em todas as suas formas.'),
    ('bb000000-0000-4000-8000-000000005605'::uuid, 'ba000000-0000-4000-8000-000000000056'::uuid, 5::smallint, 'E', 'ninguém poderá ser culpado por ação ou omissão que, no momento, não constituíam delito, admitindo-se apenas a imposição de pena mais grave do que aquela que, no momento da prática, era aplicável ao ato delituoso, se previsto em norma de direito internacional.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000056'::uuid)
on conflict (id) do nothing;

-- Q57 - direitos-humanos (Convenção Americana sobre Direitos Humanos) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000057'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Convenção Americana sobre Direitos Humanos',
  'FCC',
  2023,
  57,
  'A Constituição brasileira estabelece que é dever da família, da sociedade e do Estado, em relação à criança, ao adolescente e ao jovem, colocá-los a salvo de toda forma de negligência, discriminação, exploração, violência, crueldade e opressão. Entre outras regras consagradas em tratados e convenções internacionais de que o Estado brasileiro é partícipe, referida norma constitucional guarda relação com previsão contida na Convenção Americana sobre Direitos Humanos (Pacto de San José da Costa Rica, de 1969), segundo a qual',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000005701'::uuid, 'ba000000-0000-4000-8000-000000000057'::uuid, 1::smallint, 'A', 'toda criança tem direito às medidas de proteção que a sua condição de menor requer por parte da sua família, da sociedade e do Estado.'),
    ('bb000000-0000-4000-8000-000000005702'::uuid, 'ba000000-0000-4000-8000-000000000057'::uuid, 2::smallint, 'B', 'a criança e o adolescente gozam de todos os direitos fundamentais inerentes à pessoa humana, autorizada sua suspensão apenas em caso de guerra, de perigo público ou outra emergência que ameace a segurança do Estado.'),
    ('bb000000-0000-4000-8000-000000005703'::uuid, 'ba000000-0000-4000-8000-000000000057'::uuid, 3::smallint, 'C', 'ninguém deve ser constrangido a executar trabalho forçado ou obrigatório, sendo proibido o cumprimento de pena dessa natureza, ainda que o país a prescreva e que seja imposta por juiz ou tribunal competente.'),
    ('bb000000-0000-4000-8000-000000005704'::uuid, 'ba000000-0000-4000-8000-000000000057'::uuid, 4::smallint, 'D', 'a infância tem direito a cuidados e assistência especiais, devendo todas as crianças, nascidas dentro ou fora do matrimônio, gozar da mesma proteção social.'),
    ('bb000000-0000-4000-8000-000000005705'::uuid, 'ba000000-0000-4000-8000-000000000057'::uuid, 5::smallint, 'E', 'devem ser concedidas à família as mais amplas proteção e assistência possíveis, especialmente para a sua constituição e enquanto for responsável pela criação e educação dos filhos.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000057'::uuid)
on conflict (id) do nothing;

-- Q58 - direitos-humanos (Convenção Americana sobre Direitos Humanos) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000058'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Convenção Americana sobre Direitos Humanos',
  'FCC',
  2023,
  58,
  'Ao dispor sobre os direitos de circulação e residência, a Convenção Americana sobre Direitos Humanos (Pacto de San José da Costa Rica, de 1969) estabelece que',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000005801'::uuid, 'ba000000-0000-4000-8000-000000000058'::uuid, 1::smallint, 'A', 'a expulsão de estrangeiro que se ache legalmente no território de Estado-Parte na Convenção deve se dar mediante decisão adotada conforme a lei, somente sendo admitida a expulsão coletiva de estrangeiros nos casos de risco à integridade do território ou à segurança nacional.'),
    ('bb000000-0000-4000-8000-000000005802'::uuid, 'ba000000-0000-4000-8000-000000000058'::uuid, 2::smallint, 'B', 'o exercício desses direitos pode ser restringido, em virtude de lei, na medida indispensável, numa sociedade democrática, para, entre outras finalidades, proteger a moral ou a saúde públicas, ou os direitos e liberdades das demais pessoas.'),
    ('bb000000-0000-4000-8000-000000005803'::uuid, 'ba000000-0000-4000-8000-000000000058'::uuid, 3::smallint, 'C', 'toda pessoa tem o direito de sair livremente de qualquer país, exceto do próprio, em que o exercício desse direito pode ser restringido, por decisão da autoridade administrativa, em zonas determinadas, por motivo de interesse público.'),
    ('bb000000-0000-4000-8000-000000005804'::uuid, 'ba000000-0000-4000-8000-000000000058'::uuid, 4::smallint, 'D', 'toda pessoa tem o direito de buscar e receber asilo em território estrangeiro, em caso de perseguição por delitos políticos ou comuns conexos com delitos políticos, independentemente da legislação de cada Estado.'),
    ('bb000000-0000-4000-8000-000000005805'::uuid, 'ba000000-0000-4000-8000-000000000058'::uuid, 5::smallint, 'E', 'o estrangeiro não pode ser entregue a outro país, onde seu direito à vida ou à liberdade pessoal esteja em risco de violação por causa da sua raça, nacionalidade, religião, condição social ou de suas opiniões políticas, exceto se se tratar de seu país de origem.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000058'::uuid)
on conflict (id) do nothing;

-- Q59 - direitos-humanos (Pacto Internacional dos Direitos Econômicos, Sociais e Culturais) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000059'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Pacto Internacional dos Direitos Econômicos, Sociais e Culturais',
  'FCC',
  2023,
  59,
  'Relativamente à educação e à cultura, de acordo com o Pacto Internacional dos Direitos Econômicos, Sociais e Culturais, os Estados Parte reconhecem que
I. a educação deverá capacitar todas as pessoas a participar efetivamente de uma sociedade livre, favorecer a compreensão, a tolerância e a amizade entre todas as nações e entre todos os grupos raciais, étnicos ou religiosos.
II. cada indivíduo tem o direito de participar da vida cultural, de desfrutar o processo científico e suas aplicações, e de beneficiar-se da proteção dos interesses morais e materiais decorrentes de toda a produção científica, literária ou artística de que seja autor.
III. indivíduos e entidades têm liberdade de criar e dirigir instituições de ensino, desde que respeitados os princípios estabelecidos no Pacto e que essas instituições observem os padrões mínimos prescritos pelo Estado.
Está correto o que se afirma em',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000005901'::uuid, 'ba000000-0000-4000-8000-000000000059'::uuid, 1::smallint, 'A', 'I e II, apenas.'),
    ('bb000000-0000-4000-8000-000000005902'::uuid, 'ba000000-0000-4000-8000-000000000059'::uuid, 2::smallint, 'B', 'II e III, apenas.'),
    ('bb000000-0000-4000-8000-000000005903'::uuid, 'ba000000-0000-4000-8000-000000000059'::uuid, 3::smallint, 'C', 'I, II e III.'),
    ('bb000000-0000-4000-8000-000000005904'::uuid, 'ba000000-0000-4000-8000-000000000059'::uuid, 4::smallint, 'D', 'I, apenas.'),
    ('bb000000-0000-4000-8000-000000005905'::uuid, 'ba000000-0000-4000-8000-000000000059'::uuid, 5::smallint, 'E', 'III, apenas.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000059'::uuid)
on conflict (id) do nothing;

-- Q60 - direitos-humanos (Direitos humanos das mulheres) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000060'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos humanos das mulheres',
  'FCC',
  2023,
  60,
  'Considere os seguintes compromissos, extraídos de instrumentos internacionais de proteção dos direitos humanos, dos quais a República Federativa do Brasil é signatária:
I. Encorajar os homens a participar plenamente de todas as ações orientadas à busca da igualdade.
II. Promover um desenvolvimento sustentado centrado na pessoa, incluindo o crescimento econômico sustentado através da educação básica, educação durante toda a vida, alfabetização e capacitação e atenção primária à saúde das meninas e das mulheres.
III. Assegurar um salário equitativo e uma remuneração igual por um trabalho de igual valor, sem qualquer distinção; em particular, as mulheres deverão ter a garantia de condições de trabalho não inferiores às dos homens e perceber a mesma remuneração que eles por trabalho igual.
Referidos compromissos integram:',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000006001'::uuid, 'ba000000-0000-4000-8000-000000000060'::uuid, 1::smallint, 'A', 'I, II e III, a Declaração de Pequim Adotada pela Quarta Conferência Mundial sobre as Mulheres.'),
    ('bb000000-0000-4000-8000-000000006002'::uuid, 'ba000000-0000-4000-8000-000000000060'::uuid, 2::smallint, 'B', 'I, o Pacto Internacional dos Direitos Econômicos, Sociais e Culturais, II e III, a Declaração Universal dos Direitos Humanos.'),
    ('bb000000-0000-4000-8000-000000006003'::uuid, 'ba000000-0000-4000-8000-000000000060'::uuid, 3::smallint, 'C', 'I, a Declaração Universal dos Direitos Humanos, II Convenção Americana sobre Direitos Humano; e III, a Declaração de Pequim Adotada pela Quarta Conferência Mundial sobre as Mulheres.'),
    ('bb000000-0000-4000-8000-000000006004'::uuid, 'ba000000-0000-4000-8000-000000000060'::uuid, 4::smallint, 'D', 'I, II e III, a Convenção Americana sobre Direitos Humanos.'),
    ('bb000000-0000-4000-8000-000000006005'::uuid, 'ba000000-0000-4000-8000-000000000060'::uuid, 5::smallint, 'E', 'I e II, a Declaração de Pequim Adotada pela Quarta Conferência Mundial sobre as Mulheres; e III, o Pacto Internacional dos Direitos Econômicos, Sociais e Culturais.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000060'::uuid)
on conflict (id) do nothing;

-- Q61 - direito-administrativo (Interesse público) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000061'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Interesse público',
  'FCC',
  2023,
  61,
  'No exercício de suas atividades, a Administração Pública',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000006101'::uuid, 'ba000000-0000-4000-8000-000000000061'::uuid, 1::smallint, 'A', 'não tem como objetivo trabalhar em favor da cultura, de uma maneira geral, por se tratar de manifestação estritamente privada, desprovida de interesse público.'),
    ('bb000000-0000-4000-8000-000000006102'::uuid, 'ba000000-0000-4000-8000-000000000061'::uuid, 2::smallint, 'B', 'tem como objetivo apenas a prestação de segurança pública à coletividade, tendo os agentes públicos plenos poderes para atingir os seus fins.'),
    ('bb000000-0000-4000-8000-000000006103'::uuid, 'ba000000-0000-4000-8000-000000000061'::uuid, 3::smallint, 'C', 'tem como objetivo trabalhar a favor do interesse público, por meio da prestação de serviços públicos e fomento de iniciativas de utilidade pública, dentre outros.'),
    ('bb000000-0000-4000-8000-000000006104'::uuid, 'ba000000-0000-4000-8000-000000000061'::uuid, 4::smallint, 'D', 'tem como objetivo restringir-se à forma centralizada e concentrada de atribuição de competências, pois somente o Poder Executivo é competente para a prestação de serviço de qualidade ao administrado.'),
    ('bb000000-0000-4000-8000-000000006105'::uuid, 'ba000000-0000-4000-8000-000000000061'::uuid, 5::smallint, 'E', 'tem como objetivo a observância pelo administrador dos usos e costumes da região administrada, ainda que a vontade da lei fixe finalidade a ser perseguida de modo diverso.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000061'::uuid)
on conflict (id) do nothing;

-- Q62 - direito-administrativo (Poder de polícia) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000062'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Poder de polícia',
  'FCC',
  2023,
  62,
  'Relativamente ao poder de polícia da Administração Pública,',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000006201'::uuid, 'ba000000-0000-4000-8000-000000000062'::uuid, 1::smallint, 'A', 'a polícia administrativa deve atuar preventiva e repressivamente quando há ilícito penal.'),
    ('bb000000-0000-4000-8000-000000006202'::uuid, 'ba000000-0000-4000-8000-000000000062'::uuid, 2::smallint, 'B', 'cabe à polícia judiciária proibir o porte de arma de fogo ou a direção de veículos automotores.'),
    ('bb000000-0000-4000-8000-000000006203'::uuid, 'ba000000-0000-4000-8000-000000000062'::uuid, 3::smallint, 'C', 'restringe-se a sua atuação ao âmbito da polícia judiciária, sendo vedado o seu exercício em se tratando de polícia administrativa.'),
    ('bb000000-0000-4000-8000-000000006204'::uuid, 'ba000000-0000-4000-8000-000000000062'::uuid, 4::smallint, 'D', 'é a atividade do Estado consistente em limitar o exercício do interesse público em detrimento dos direitos individuais do cidadão.'),
    ('bb000000-0000-4000-8000-000000006205'::uuid, 'ba000000-0000-4000-8000-000000000062'::uuid, 5::smallint, 'E', 'é a atividade do Estado por meio da qual se limita ou disciplina o exercício de direitos em benefício do interesse público.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000062'::uuid)
on conflict (id) do nothing;

-- Q63 - direito-administrativo (Princípio da legalidade) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000063'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Princípio da legalidade',
  'FCC',
  2023,
  63,
  'Em virtude do princípio constitucional da legalidade que rege a Administração Pública,',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000006301'::uuid, 'ba000000-0000-4000-8000-000000000063'::uuid, 1::smallint, 'A', 'ao administrador faculta-se atuar sem previsão legal, pautando-se apenas pela sua vontade pessoal.'),
    ('bb000000-0000-4000-8000-000000006302'::uuid, 'ba000000-0000-4000-8000-000000000063'::uuid, 2::smallint, 'B', 'age licitamente o administrador que atuar em conformidade com o que estiver previsto no ordenamento jurídico.'),
    ('bb000000-0000-4000-8000-000000006303'::uuid, 'ba000000-0000-4000-8000-000000000063'::uuid, 3::smallint, 'C', 'o interesse do particular se sobrepõe ao interesse da Administração quando contrariá-lo.'),
    ('bb000000-0000-4000-8000-000000006304'::uuid, 'ba000000-0000-4000-8000-000000000063'::uuid, 4::smallint, 'D', 'pode o administrador emitir, em benefício pessoal, orientação colidente com aquela estabelecida previamente no ordenamento jurídico, mediante justificativa expressa, em processo administrativo.'),
    ('bb000000-0000-4000-8000-000000006305'::uuid, 'ba000000-0000-4000-8000-000000000063'::uuid, 5::smallint, 'E', 'a apuração e avaliação da conduta do agente público será delegada ao particular, pois este detém maior capacidade técnica.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000063'::uuid)
on conflict (id) do nothing;

-- Q64 - direito-administrativo (Abuso de poder) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000064'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Abuso de poder',
  'FCC',
  2023,
  64,
  'Na hipótese de o administrador público praticar conduta fora dos limites da lei, expressa ou implicitamente, produzindo resultado ilegítimo, haverá',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000006401'::uuid, 'ba000000-0000-4000-8000-000000000064'::uuid, 1::smallint, 'A', 'exercício regular de direito.'),
    ('bb000000-0000-4000-8000-000000006402'::uuid, 'ba000000-0000-4000-8000-000000000064'::uuid, 2::smallint, 'B', 'aplicação regular de prerrogativa.'),
    ('bb000000-0000-4000-8000-000000006403'::uuid, 'ba000000-0000-4000-8000-000000000064'::uuid, 3::smallint, 'C', 'uso do poder-dever ínsito ao agente público.'),
    ('bb000000-0000-4000-8000-000000006404'::uuid, 'ba000000-0000-4000-8000-000000000064'::uuid, 4::smallint, 'D', 'abuso de poder.'),
    ('bb000000-0000-4000-8000-000000006405'::uuid, 'ba000000-0000-4000-8000-000000000064'::uuid, 5::smallint, 'E', 'utilização do direito administrativo de agir.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000064'::uuid)
on conflict (id) do nothing;

-- Q65 - direito-administrativo (Estatuto dos Policiais Militares da Bahia) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000065'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Estatuto dos Policiais Militares da Bahia',
  'FCC',
  2023,
  65,
  'Nos termos do Estatuto dos Policiais Militares do Estado da Bahia (Lei Estadual nº 7.990/2001), são formas de provimento do cargo de policial militar:',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000006501'::uuid, 'ba000000-0000-4000-8000-000000000065'::uuid, 1::smallint, 'A', 'nomeação e reintegração.'),
    ('bb000000-0000-4000-8000-000000006502'::uuid, 'ba000000-0000-4000-8000-000000000065'::uuid, 2::smallint, 'B', 'nomeação e remoção.'),
    ('bb000000-0000-4000-8000-000000006503'::uuid, 'ba000000-0000-4000-8000-000000000065'::uuid, 3::smallint, 'C', 'remoção e reintegração.'),
    ('bb000000-0000-4000-8000-000000006504'::uuid, 'ba000000-0000-4000-8000-000000000065'::uuid, 4::smallint, 'D', 'reintegração e transferência.'),
    ('bb000000-0000-4000-8000-000000006505'::uuid, 'ba000000-0000-4000-8000-000000000065'::uuid, 5::smallint, 'E', 'transferência e nomeação.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000065'::uuid)
on conflict (id) do nothing;

-- Q66 - direito-penal (Arrependimento posterior) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000066'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Arrependimento posterior',
  'FCC',
  2023,
  66,
  'Pedro e Paulo praticaram crime de furto em concurso de pessoas, tendo o delito chegado ao conhecimento das autoridades. Após o oferecimento da denúncia pelo Ministério Público, Pedro, sem o conhecimento de Paulo, restituiu o objeto furtado. O juiz da comarca ainda não analisou a denúncia. Diante da situação hipotética acima mencionada,',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000006601'::uuid, 'ba000000-0000-4000-8000-000000000066'::uuid, 1::smallint, 'A', 'Pedro e Paulo não terão qualquer benefício, pois a restituição se deu após a denúncia.'),
    ('bb000000-0000-4000-8000-000000006602'::uuid, 'ba000000-0000-4000-8000-000000000066'::uuid, 2::smallint, 'B', 'somente Pedro fará jus à causa de diminuição relativa ao arrependimento posterior.'),
    ('bb000000-0000-4000-8000-000000006603'::uuid, 'ba000000-0000-4000-8000-000000000066'::uuid, 3::smallint, 'C', 'Pedro e Paulo fazem jus à causa de diminuição relativa ao arrependimento posterior.'),
    ('bb000000-0000-4000-8000-000000006604'::uuid, 'ba000000-0000-4000-8000-000000000066'::uuid, 4::smallint, 'D', 'Pedro e Paulo fazem jus ao benefício de redução da pena relativa à desistência eficaz.'),
    ('bb000000-0000-4000-8000-000000006605'::uuid, 'ba000000-0000-4000-8000-000000000066'::uuid, 5::smallint, 'E', 'somente Pedro fará jus à causa de diminuição relativa à desistência eficaz.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000066'::uuid)
on conflict (id) do nothing;

-- Q67 - direito-penal (Legítima defesa) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000067'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Legítima defesa',
  'FCC',
  2023,
  67,
  'Adriano, soldado da polícia militar, sacava uma certa quantia em dinheiro no caixa eletrônico existente em uma praça do município, ocasião em que foi abordado por Flávio que, fazendo uso de um estilete, anunciou o assalto, subtraindo o valor sacado por Adriano naquele instante. Na sequência, Flávio foge do local em sua bicicleta, ocasião em que Adriano, armado de um revólver, passa a persegui-lo, localizando-o, aproximadamente, uma hora depois dos fatos, há três quilômetros do local, quando então efetua um disparo contra Adriano que, ferido, cai de sua bicicleta, vindo a falecer no local. Diante da situação acima descrita, Adriano',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000006701'::uuid, 'ba000000-0000-4000-8000-000000000067'::uuid, 1::smallint, 'A', 'deverá responder pelo excesso, embora tenha agido em legítima defesa.'),
    ('bb000000-0000-4000-8000-000000006702'::uuid, 'ba000000-0000-4000-8000-000000000067'::uuid, 2::smallint, 'B', 'praticou crime de homicídio doloso contra Flávio.'),
    ('bb000000-0000-4000-8000-000000006703'::uuid, 'ba000000-0000-4000-8000-000000000067'::uuid, 3::smallint, 'C', 'ficará isento de pena diante da inexigibilidade de conduta diversa.'),
    ('bb000000-0000-4000-8000-000000006704'::uuid, 'ba000000-0000-4000-8000-000000000067'::uuid, 4::smallint, 'D', 'estará acobertado pela excludente da legítima defesa.'),
    ('bb000000-0000-4000-8000-000000006705'::uuid, 'ba000000-0000-4000-8000-000000000067'::uuid, 5::smallint, 'E', 'ficará isento de pena por ter agido em estrito cumprimento de um dever legal.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000067'::uuid)
on conflict (id) do nothing;

-- Q68 - direito-penal (Crime de tortura) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000068'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Crime de tortura',
  'FCC',
  2023,
  68,
  'Analise as assertivas abaixo:
I. O cumprimento da pena do crime de tortura se dará integralmente em regime fechado, vedando-se a progressão.
II. A condenação no crime de tortura acarretará a perda do cargo, função ou emprego público e a interdição para seu exercício pelo dobro do prazo da pena aplicada.
III. O crime de tortura é inafiançável e insuscetível de graça ou anistia.
IV. Aumenta-se a pena do crime de tortura até o dobro se ele for cometido mediante sequestro.
De acordo com o que estabelece a Lei nº 9.455/1997, que define os crimes de tortura e dá outras providências, está correto APENAS o que se afirma em',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000006801'::uuid, 'ba000000-0000-4000-8000-000000000068'::uuid, 1::smallint, 'A', 'I, III e IV.'),
    ('bb000000-0000-4000-8000-000000006802'::uuid, 'ba000000-0000-4000-8000-000000000068'::uuid, 2::smallint, 'B', 'I e IV.'),
    ('bb000000-0000-4000-8000-000000006803'::uuid, 'ba000000-0000-4000-8000-000000000068'::uuid, 3::smallint, 'C', 'I e III.'),
    ('bb000000-0000-4000-8000-000000006804'::uuid, 'ba000000-0000-4000-8000-000000000068'::uuid, 4::smallint, 'D', 'II e IV.'),
    ('bb000000-0000-4000-8000-000000006805'::uuid, 'ba000000-0000-4000-8000-000000000068'::uuid, 5::smallint, 'E', 'II e III.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000068'::uuid)
on conflict (id) do nothing;

-- Q69 - direito-penal (Corrupção ativa e passiva) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000069'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Corrupção ativa e passiva',
  'FCC',
  2023,
  69,
  'Arthur mantinha um estabelecimento no centro da cidade onde explorava a prática ilegal de jogos de azar. Tomando ciência desse fato, os policiais civis Bruno e Cândido dirigiram-se até o local, ocasião em que lhes foi oferecida, por parte de Arthur, determinada quantia em dinheiro para que não fossem apreendidos os equipamentos de jogo ilegal, o que foi por eles prontamente aceito. Diante da situação hipotética acima mencionada,',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000006901'::uuid, 'ba000000-0000-4000-8000-000000000069'::uuid, 1::smallint, 'A', 'todos os envolvidos praticaram o crime de corrupção ativa.'),
    ('bb000000-0000-4000-8000-000000006902'::uuid, 'ba000000-0000-4000-8000-000000000069'::uuid, 2::smallint, 'B', 'Arthur praticou o crime de corrupção passiva, enquanto Bruno e Cândido praticaram o crime de corrupção ativa.'),
    ('bb000000-0000-4000-8000-000000006903'::uuid, 'ba000000-0000-4000-8000-000000000069'::uuid, 3::smallint, 'C', 'Arthur praticou o crime de corrupção ativa, enquanto Bruno e Cândido praticaram o crime de corrupção passiva.'),
    ('bb000000-0000-4000-8000-000000006904'::uuid, 'ba000000-0000-4000-8000-000000000069'::uuid, 4::smallint, 'D', 'todos os envolvidos praticaram o crime de corrupção passiva.'),
    ('bb000000-0000-4000-8000-000000006905'::uuid, 'ba000000-0000-4000-8000-000000000069'::uuid, 5::smallint, 'E', 'a conduta de Arthur somente será enquadrada como contravenção pela prática de jogos de azar, enquanto a dos policiais será tipificada como corrupção ativa.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000069'::uuid)
on conflict (id) do nothing;

-- Q70 - direito-penal (Importunação sexual) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000070'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Importunação sexual',
  'FCC',
  2023,
  70,
  'Marina pedalava sua bicicleta em via pública, ocasião em que Carlos, pilotando sua motocicleta no mesmo local, aproximou-se da ciclista. Aproveitando-se da distração de Marina, Carlos passou sua mão nas nádegas da vítima, empreendendo, na sequência, fuga do local. Diante da situação hipotética acima mencionada, Carlos praticou em tese o crime de',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000007001'::uuid, 'ba000000-0000-4000-8000-000000000070'::uuid, 1::smallint, 'A', 'importunação sexual.'),
    ('bb000000-0000-4000-8000-000000007002'::uuid, 'ba000000-0000-4000-8000-000000000070'::uuid, 2::smallint, 'B', 'assédio sexual.'),
    ('bb000000-0000-4000-8000-000000007003'::uuid, 'ba000000-0000-4000-8000-000000000070'::uuid, 3::smallint, 'C', 'tentativa de estupro.'),
    ('bb000000-0000-4000-8000-000000007004'::uuid, 'ba000000-0000-4000-8000-000000000070'::uuid, 4::smallint, 'D', 'estupro consumado.'),
    ('bb000000-0000-4000-8000-000000007005'::uuid, 'ba000000-0000-4000-8000-000000000070'::uuid, 5::smallint, 'E', 'estupro privilegiado.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000070'::uuid)
on conflict (id) do nothing;

-- Q71 - igualdade-racial-e-de-genero (Estatuto da Igualdade Racial) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000071'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Estatuto da Igualdade Racial',
  'FCC',
  2023,
  71,
  'De acordo com o Estatuto de Igualdade Racial, o estudo da história geral da África e da história da população negra no Brasil é',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000007101'::uuid, 'ba000000-0000-4000-8000-000000000071'::uuid, 1::smallint, 'A', 'obrigatório somente nos estabelecimentos de ensino fundamental e de ensino médio públicos.'),
    ('bb000000-0000-4000-8000-000000007102'::uuid, 'ba000000-0000-4000-8000-000000000071'::uuid, 2::smallint, 'B', 'facultativo nos estabelecimentos de ensino fundamental e de ensino médio, públicos e privados.'),
    ('bb000000-0000-4000-8000-000000007103'::uuid, 'ba000000-0000-4000-8000-000000000071'::uuid, 3::smallint, 'C', 'obrigatório nos estabelecimentos de ensino fundamental e de ensino médio, públicos e privados.'),
    ('bb000000-0000-4000-8000-000000007104'::uuid, 'ba000000-0000-4000-8000-000000000071'::uuid, 4::smallint, 'D', 'facultativo somente nos estabelecimentos de ensino fundamental e de ensino médio privados.'),
    ('bb000000-0000-4000-8000-000000007105'::uuid, 'ba000000-0000-4000-8000-000000000071'::uuid, 5::smallint, 'E', 'obrigatório somente nos estabelecimentos de ensino médio públicos e privados.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000071'::uuid)
on conflict (id) do nothing;

-- Q72 - igualdade-racial-e-de-genero (Violência doméstica e familiar) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000072'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Violência doméstica e familiar',
  'FCC',
  2023,
  72,
  'Sobre a inquirição da mulher em situação de violência doméstica e familiar, avalie as assertivas abaixo:
I. O depoimento não poderá ser registrado em meio eletrônico ou magnético.
II. A mulher em situação de violência doméstica e familiar poderá ser inquirida sucessivas vezes sobre o mesmo fato nos âmbitos criminal, cível e administrativo, bem como ser questionada sobre a vida privada.
III. Deve-se garantir que, em nenhuma hipótese, a mulher em situação de violência doméstica e familiar terá contato direto com investigados ou suspeitos e pessoas a eles relacionadas.
Está correto o que consta APENAS de',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000007201'::uuid, 'ba000000-0000-4000-8000-000000000072'::uuid, 1::smallint, 'A', 'I.'),
    ('bb000000-0000-4000-8000-000000007202'::uuid, 'ba000000-0000-4000-8000-000000000072'::uuid, 2::smallint, 'B', 'III.'),
    ('bb000000-0000-4000-8000-000000007203'::uuid, 'ba000000-0000-4000-8000-000000000072'::uuid, 3::smallint, 'C', 'II.'),
    ('bb000000-0000-4000-8000-000000007204'::uuid, 'ba000000-0000-4000-8000-000000000072'::uuid, 4::smallint, 'D', 'I e III.'),
    ('bb000000-0000-4000-8000-000000007205'::uuid, 'ba000000-0000-4000-8000-000000000072'::uuid, 5::smallint, 'E', 'I e II.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000072'::uuid)
on conflict (id) do nothing;

-- Q73 - igualdade-racial-e-de-genero (Afianabilidade) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000073'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Afianabilidade',
  'FCC',
  2023,
  73,
  'É considerado afiançável o crime de',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000007301'::uuid, 'ba000000-0000-4000-8000-000000000073'::uuid, 1::smallint, 'A', 'tortura.'),
    ('bb000000-0000-4000-8000-000000007302'::uuid, 'ba000000-0000-4000-8000-000000000073'::uuid, 2::smallint, 'B', 'racismo.'),
    ('bb000000-0000-4000-8000-000000007303'::uuid, 'ba000000-0000-4000-8000-000000000073'::uuid, 3::smallint, 'C', 'tráfico de entorpecentes.'),
    ('bb000000-0000-4000-8000-000000007304'::uuid, 'ba000000-0000-4000-8000-000000000073'::uuid, 4::smallint, 'D', 'ameaça no âmbito de violência doméstica e familiar contra a mulher.'),
    ('bb000000-0000-4000-8000-000000007305'::uuid, 'ba000000-0000-4000-8000-000000000073'::uuid, 5::smallint, 'E', 'ação de grupos armados, civis ou militares, contra a ordem constitucional e o Estado Democrático.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000073'::uuid)
on conflict (id) do nothing;

-- Q74 - igualdade-racial-e-de-genero (Eliminação de todas as formas de discriminação contra a mulher) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000074'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Eliminação de todas as formas de discriminação contra a mulher',
  'FCC',
  2023,
  74,
  'De acordo com a Convenção sobre a Eliminação de Todas as Formas de Discriminação contra a Mulher, os Estados Partes se comprometem a
I. tomar as medidas apropriadas para eliminar a discriminação contra a mulher praticada por qualquer pessoa ou órgãos públicos, mas não em relação às empresas.
II. adotar todas as medidas adequadas, inclusive de caráter legislativo, para modificar ou derrogar leis, regulamentos, usos e práticas que constituam discriminação contra a mulher.
III. derrogar todas as disposições penais nacionais que constituam discriminação contra a mulher.
Está correto o que consta em',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000007401'::uuid, 'ba000000-0000-4000-8000-000000000074'::uuid, 1::smallint, 'A', 'III, apenas.'),
    ('bb000000-0000-4000-8000-000000007402'::uuid, 'ba000000-0000-4000-8000-000000000074'::uuid, 2::smallint, 'B', 'I e II, apenas.'),
    ('bb000000-0000-4000-8000-000000007403'::uuid, 'ba000000-0000-4000-8000-000000000074'::uuid, 3::smallint, 'C', 'I e III apenas.'),
    ('bb000000-0000-4000-8000-000000007404'::uuid, 'ba000000-0000-4000-8000-000000000074'::uuid, 4::smallint, 'D', 'I, II e III.'),
    ('bb000000-0000-4000-8000-000000007405'::uuid, 'ba000000-0000-4000-8000-000000000074'::uuid, 5::smallint, 'E', 'II e III, apenas.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000074'::uuid)
on conflict (id) do nothing;

-- Q75 - igualdade-racial-e-de-genero (Objetivos fundamentais da República) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000075'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Objetivos fundamentais da República',
  'FCC',
  2023,
  75,
  'São objetivos fundamentais da República Federativa do Brasil:
I. promover o bem de todos, sem preconceitos de origem, raça, sexo, cor, idade e quaisquer outras formas de discriminação.
II. permitir a livre manifestação do pensamento, sendo permitido o anonimato.
III. erradicar a pobreza e a marginalização e reduzir as desigualdades sociais e regionais.
Está correto o que consta de',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000007501'::uuid, 'ba000000-0000-4000-8000-000000000075'::uuid, 1::smallint, 'A', 'I e III, apenas'),
    ('bb000000-0000-4000-8000-000000007502'::uuid, 'ba000000-0000-4000-8000-000000000075'::uuid, 2::smallint, 'B', 'II e III, apenas.'),
    ('bb000000-0000-4000-8000-000000007503'::uuid, 'ba000000-0000-4000-8000-000000000075'::uuid, 3::smallint, 'C', 'I, apenas'),
    ('bb000000-0000-4000-8000-000000007504'::uuid, 'ba000000-0000-4000-8000-000000000075'::uuid, 4::smallint, 'D', 'II, apenas.'),
    ('bb000000-0000-4000-8000-000000007505'::uuid, 'ba000000-0000-4000-8000-000000000075'::uuid, 5::smallint, 'E', 'I, II e III.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000075'::uuid)
on conflict (id) do nothing;

-- Q76 - direito-penal-militar (Violência contra superior) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000076'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Violência contra superior',
  'FCC',
  2023,
  76,
  'De acordo com o que estabelece o Código Penal Militar sobre o crime de violência contra superior (art. 157),',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000007601'::uuid, 'ba000000-0000-4000-8000-000000000076'::uuid, 1::smallint, 'A', 'se a violência é praticada com arma, a pena é aumentada de 1/6 a 1/3.'),
    ('bb000000-0000-4000-8000-000000007602'::uuid, 'ba000000-0000-4000-8000-000000000076'::uuid, 2::smallint, 'B', 'a pena é aumentada da metade, se o crime ocorre em serviço.'),
    ('bb000000-0000-4000-8000-000000007603'::uuid, 'ba000000-0000-4000-8000-000000000076'::uuid, 3::smallint, 'C', 'a pena é dobrada, se da violência resulta morte.'),
    ('bb000000-0000-4000-8000-000000007604'::uuid, 'ba000000-0000-4000-8000-000000000076'::uuid, 4::smallint, 'D', 'se da violência resulta lesão corporal, aplica-se, além da pena da violência, a do crime contra a pessoa.'),
    ('bb000000-0000-4000-8000-000000007605'::uuid, 'ba000000-0000-4000-8000-000000000076'::uuid, 5::smallint, 'E', 'se o superior é comandante da unidade a que pertence o agente, ou oficial general, a pena é aumentada da sexta parte.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000076'::uuid)
on conflict (id) do nothing;

-- Q77 - direito-penal-militar (Resistência) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000077'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Resistência',
  'FCC',
  2023,
  77,
  'Opor-se à execução de ato legal, mediante ameaça ou violência ao executor, ou a quem esteja prestando auxílio, configura, nos termos do que dispõe o Código Penal Militar, o crime de',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000007701'::uuid, 'ba000000-0000-4000-8000-000000000077'::uuid, 1::smallint, 'A', 'Resistência mediante ameaça ou violência.'),
    ('bb000000-0000-4000-8000-000000007702'::uuid, 'ba000000-0000-4000-8000-000000000077'::uuid, 2::smallint, 'B', 'Recusa de obediência.'),
    ('bb000000-0000-4000-8000-000000007703'::uuid, 'ba000000-0000-4000-8000-000000000077'::uuid, 3::smallint, 'C', 'Oposição a ordem de sentinela.'),
    ('bb000000-0000-4000-8000-000000007704'::uuid, 'ba000000-0000-4000-8000-000000000077'::uuid, 4::smallint, 'D', 'Descumprimento de missão.'),
    ('bb000000-0000-4000-8000-000000007705'::uuid, 'ba000000-0000-4000-8000-000000000077'::uuid, 5::smallint, 'E', 'Motim, revolta ou conspiração.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000077'::uuid)
on conflict (id) do nothing;

-- Q78 - direito-penal-militar (Prevaricação) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000078'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Prevaricação',
  'FCC',
  2023,
  78,
  'Emerson, policial militar, presenciou dois colegas da corporação, também militares, embriagados, deixando, em razão do sentimento de amizade que nutria por eles, de comunicar tal fato ao seu superior. Agindo dessa forma, Emerson, em tese, praticou',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000007801'::uuid, 'ba000000-0000-4000-8000-000000000078'::uuid, 1::smallint, 'A', 'o crime de desrespeito a superior.'),
    ('bb000000-0000-4000-8000-000000007802'::uuid, 'ba000000-0000-4000-8000-000000000078'::uuid, 2::smallint, 'B', 'mera infração administrativa.'),
    ('bb000000-0000-4000-8000-000000007803'::uuid, 'ba000000-0000-4000-8000-000000000078'::uuid, 3::smallint, 'C', 'o crime de descumprimento de missão.'),
    ('bb000000-0000-4000-8000-000000007804'::uuid, 'ba000000-0000-4000-8000-000000000078'::uuid, 4::smallint, 'D', 'o crime de desobediência.'),
    ('bb000000-0000-4000-8000-000000007805'::uuid, 'ba000000-0000-4000-8000-000000000078'::uuid, 5::smallint, 'E', 'o crime de prevaricação.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000078'::uuid)
on conflict (id) do nothing;

-- Q79 - direito-penal-militar (Desacato) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000079'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Desacato',
  'FCC',
  2023,
  79,
  'Analise as assertivas abaixo:
I. A pena de desacato a superior é agravada, se o superior é oficial general ou comandante da unidade a que pertence o agente.
II. As penas previstas em abstrato para os crimes de desacato a superior e desacato a militar são idênticas.
III. Haverá o crime de desobediência mesmo que a ordem da autoridade militar seja ilegal.
De acordo com o que estabelece o Código Penal Militar, está correto o que se afirma APENAS em',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000007901'::uuid, 'ba000000-0000-4000-8000-000000000079'::uuid, 1::smallint, 'A', 'II.'),
    ('bb000000-0000-4000-8000-000000007902'::uuid, 'ba000000-0000-4000-8000-000000000079'::uuid, 2::smallint, 'B', 'I e II.'),
    ('bb000000-0000-4000-8000-000000007903'::uuid, 'ba000000-0000-4000-8000-000000000079'::uuid, 3::smallint, 'C', 'I.'),
    ('bb000000-0000-4000-8000-000000007904'::uuid, 'ba000000-0000-4000-8000-000000000079'::uuid, 4::smallint, 'D', 'III.'),
    ('bb000000-0000-4000-8000-000000007905'::uuid, 'ba000000-0000-4000-8000-000000000079'::uuid, 5::smallint, 'E', 'II e III.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000079'::uuid)
on conflict (id) do nothing;

-- Q80 - direito-penal-militar (Peculato) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'ba000000-0000-4000-8000-000000000080'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Peculato',
  'FCC',
  2023,
  80,
  'Ronaldo, soldado da polícia militar, em patrulhamento pelas ruas de determinado município do Estado da Bahia, decidiu, durante o seu horário de trabalho, estacionar a viatura que conduzia, em via pública, para fazer um lanche em um estabelecimento comercial no centro da cidade, deixando as chaves no interior do veículo. Distraído, não percebeu que um indivíduo não identificado, aproveitando-se da situação, ingressou no interior da viatura e a subtraiu do local. Diante dos fatos hipotéticos acima mencionados, Ronaldo praticou, em tese, o crime de',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('bb000000-0000-4000-8000-000000008001'::uuid, 'ba000000-0000-4000-8000-000000000080'::uuid, 1::smallint, 'A', 'peculato-furto.'),
    ('bb000000-0000-4000-8000-000000008002'::uuid, 'ba000000-0000-4000-8000-000000000080'::uuid, 2::smallint, 'B', 'peculato culposo.'),
    ('bb000000-0000-4000-8000-000000008003'::uuid, 'ba000000-0000-4000-8000-000000000080'::uuid, 3::smallint, 'C', 'prevaricação.'),
    ('bb000000-0000-4000-8000-000000008004'::uuid, 'ba000000-0000-4000-8000-000000000080'::uuid, 4::smallint, 'D', 'concussão.'),
    ('bb000000-0000-4000-8000-000000008005'::uuid, 'ba000000-0000-4000-8000-000000000080'::uuid, 5::smallint, 'E', 'desobediência culposa.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2023_novas n where n.id = 'ba000000-0000-4000-8000-000000000080'::uuid)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 4. Vinculo das questoes NOVAS com o concurso PM-BA
-- ----------------------------------------------------------------------------
insert into public.questao_concursos (questao_id, concurso_id)
select q.id, c.id
  from public.questoes q
  join public.concursos c on c.slug = 'pm-ba'
  join _import_pmba_2023_novas n on n.id = q.id
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 5. Trava de seguranca: toda questao NOVA precisa ter saido como rascunho
--    ativa, nao-teste, vinculada ao concurso e com as 5 alternativas.
--    Questoes preexistentes NAO entram nesta verificacao nem sao alteradas.
-- ----------------------------------------------------------------------------
do $$
declare
  v_novas integer;
  v_inseridas integer;
  v_fora integer;
  v_alt integer;
  v_vinculos integer;
begin
  select count(*) into v_novas from _import_pmba_2023_novas;
  select count(*) into v_inseridas
    from public.questoes q
    join _import_pmba_2023_novas n on n.id = q.id;
  if v_inseridas <> v_novas then
    raise exception 'Importacao abortada: % de % questoes novas nao foram inseridas.', v_novas - v_inseridas, v_novas;
  end if;
  select count(*) into v_fora
    from public.questoes q
    join _import_pmba_2023_novas n on n.id = q.id
   where q.status <> 'rascunho' or q.is_teste or not q.ativo;
  if v_fora > 0 then
    raise exception 'Importacao abortada: % questao(oes) nova(s) nao ficaram como rascunho ativo e nao-teste.', v_fora;
  end if;
  select count(*) into v_alt
    from public.alternativas a
    join _import_pmba_2023_novas n on n.id = a.questao_id;
  if v_alt <> v_novas * 5 then
    raise exception 'Importacao abortada: esperava % alternativas para as questoes novas, encontrei %.', v_novas * 5, v_alt;
  end if;
  select count(*) into v_vinculos
    from public.questao_concursos qc
    join _import_pmba_2023_novas n on n.id = qc.questao_id
    join public.concursos c on c.id = qc.concurso_id and c.slug = 'pm-ba';
  if v_vinculos <> v_novas then
    raise exception 'Importacao abortada: esperava % vinculos com PM-BA para as questoes novas, encontrei %.', v_novas, v_vinculos;
  end if;
end;
$$;

commit;
