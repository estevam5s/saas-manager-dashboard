-- Seed dos produtos SaaS do ecossistema (dados conhecidos; métricas/preços a ajustar)
insert into public.saas_products
  (slug,name,description,category,status,domain,vercel_url,repo_url,supabase_ref,supabase_url,monthly_price,yearly_price,lifetime_price,sort_order,social)
values
('pytrack','PyTrack','Plataforma de aprendizado de Python com trilhas, exercícios, IDE, comunidade e IA.','Educação','ativo',
  'www.pytrack.com.br','https://plataforma-python.vercel.app','https://github.com/estevam5s/analista-de-dados',null,null,
  19.00,182.00,0,1,'{"site":"https://www.pytrack.com.br"}'),
('gestaoze','GestãoZe','SaaS de gestão (estoque, financeiro, cardápio, equipe, IA) para restaurantes.','Gestão','ativo',
  'gestao.restpedacinhodoceu.com.br','https://gestao-peach.vercel.app','https://github.com/estevam5s/gestaoze','jiszhmiavuxfdoxsyewm','https://jiszhmiavuxfdoxsyewm.supabase.co',
  69.90,699.00,12997.00,2,'{}'),
('concurso','Aprovação Concurso Público','Plataforma de estudos e simulados para concursos públicos.','Educação','ativo',
  null,'https://aprovacao-concurso-publico.vercel.app',null,'ahinfcvd',null,
  0,0,0,3,'{}'),
('zentrya','Zentrya CRM','CRM completo para gestão de clientes, pipeline e vendas.','CRM','ativo',
  null,'https://zentrya-crm.vercel.app',null,'nnnddemktbopffxvqjle','https://nnnddemktbopffxvqjle.supabase.co',
  0,0,0,4,'{}'),
('financeiro','Financial Analytics','SaaS de análise financeira e indicadores.','Financeiro','desenvolvimento',
  null,null,null,'trpfgxwu',null,
  0,0,0,5,'{}'),
('scrum','Scrum Master','Gestão ágil multi-equipe (Scrum/Kanban) com billing por equipe.','Produtividade','desenvolvimento',
  null,null,null,null,null,
  135.00,1296.00,0,6,'{}'),
('linkone','LinkOne','Link-in-bio: página pública de links personalizável.','Marketing','desenvolvimento',
  null,null,null,'pteoztlq','https://pteoztlq.supabase.co',
  0,0,0,7,'{}'),
('securevault','Guardião (SecureVault)','Gerenciador de senhas: cofre criptografado, gerador, cofres compartilhados, auditoria e painel admin.','Segurança','ativo',
  null,'https://securevault-saas.vercel.app','https://github.com/estevam5s/gerenciador-senhas','daujnhxudhhebqywfgtb','https://daujnhxudhhebqywfgtb.supabase.co',
  14.90,149.00,0,8,'{}'),
('vetcrm','VetCRM','SaaS de gestão para clínicas veterinárias: pets, tutores, agenda, prontuários e assistente de IA.','Gestão','ativo',
  null,'https://vetcrm-saas.vercel.app','https://github.com/estevam5s/vetcrm-veterinary-dashboard','khqttliugkyppncymlnk','https://khqttliugkyppncymlnk.supabase.co',
  129.00,1290.00,0,9,'{}'),
('synthax','Synthax Analyzer','SaaS para professores de programação: gestão de alunos, turmas, aulas, provas e análise de complexidade.','Educação','ativo',
  null,'https://synthax-analyzer.vercel.app','https://github.com/estevam5s/synthax-analyzer','jbjwqnzaagzoetzssgeh','https://jbjwqnzaagzoetzssgeh.supabase.co',
  49.00,490.00,0,10,'{}'),
('tarefas','Donezo — Gestão de Tarefas','Plataforma de gestão de tarefas e projetos: quadros, calendário, equipe, automações e relatórios.','Produtividade','ativo',
  null,'https://gerenciamento-tarefas-ten.vercel.app','https://github.com/estevam5s/modern-task-management','nkrnfihbfbjjitzdntpc','https://nkrnfihbfbjjitzdntpc.supabase.co',
  39.00,390.00,0,11,'{}'),
('jurisia','JurisIA','SaaS jurídico com IA para advogados e escritórios: CRM, processos, prazos, audiências, contratos, financeiro, jurimetria, timesheet e petições com IA.','Jurídico','ativo',
  'jurisia-advogados.vercel.app','https://jurisia-advogados.vercel.app','https://github.com/estevam5s/jurisia-saas','sysnjvdolpqidrpgolcn','https://sysnjvdolpqidrpgolcn.supabase.co',
  129.00,1238.00,2997.00,12,'{"site":"https://jurisia-advogados.vercel.app"}'),
('clonify','Clonify','Clone qualquer site em segundos: HTML, CSS, JS e assets. Download em ZIP, editor visual, API e hospedagem em .clonify.dev.','Ferramentas','ativo',
  'clonify-app.vercel.app','https://clonify-app.vercel.app','https://github.com/estevam5s/clonify','pwldgznjdtgxalyoumfn','https://pwldgznjdtgxalyoumfn.supabase.co',
  79.00,758.00,0,13,'{"site":"https://clonify-app.vercel.app"}')
on conflict (slug) do update set
  name=excluded.name, description=excluded.description, category=excluded.category, status=excluded.status,
  domain=excluded.domain, vercel_url=excluded.vercel_url, repo_url=excluded.repo_url,
  supabase_ref=excluded.supabase_ref, supabase_url=excluded.supabase_url,
  monthly_price=excluded.monthly_price, yearly_price=excluded.yearly_price, lifetime_price=excluded.lifetime_price,
  sort_order=excluded.sort_order, social=excluded.social;

-- Variáveis/acessos (config não-secreta; service_role/keys ficam fora por segurança)
insert into public.saas_env_vars (product_id, key, value, category, is_secret)
select p.id, 'SUPABASE_URL', p.supabase_url, 'supabase', false
from public.saas_products p where p.supabase_url is not null
on conflict do nothing;
insert into public.saas_env_vars (product_id, key, value, category, is_secret)
select p.id, 'SUPABASE_REF', p.supabase_ref, 'supabase', false
from public.saas_products p where p.supabase_ref is not null
on conflict do nothing;
