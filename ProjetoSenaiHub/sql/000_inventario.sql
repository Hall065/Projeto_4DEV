-- Executar no SQL Editor do destino confirmado. Retorna metadados e totais.
BEGIN READ ONLY;
SELECT n.nspname AS schema, c.relname AS relacao, c.relkind AS tipo,
       c.relrowsecurity AS rls, c.reloptions AS opcoes,
       pg_relation_is_updatable(c.oid,true) AS mascara_de_escrita
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname IN ('hub','connect','grid','safe','public')
  AND c.relkind IN ('r','p','v','m') ORDER BY 1,2;
SELECT table_schema, table_name, column_name, data_type, udt_name, is_nullable
FROM information_schema.columns WHERE table_schema IN ('hub','connect','grid','safe','public')
ORDER BY 1,2,ordinal_position;
SELECT n.nspname, c.relname, k.conname, pg_get_constraintdef(k.oid)
FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname IN ('hub','connect','grid','safe','public') ORDER BY 1,2,3;
SELECT schemaname, tablename, indexname, indexdef FROM pg_indexes
WHERE schemaname IN ('hub','connect','grid','safe','public') ORDER BY 1,2,3;
SELECT schemaname,tablename,policyname,roles,cmd,qual,with_check FROM pg_policies
WHERE schemaname IN ('hub','connect','grid','safe','public','storage') ORDER BY 1,2,3;
SELECT table_schema,table_name,grantee,privilege_type FROM information_schema.role_table_grants
WHERE table_schema IN ('hub','connect','grid','safe','public','storage') ORDER BY 1,2,3,4;
SELECT n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) AS argumentos,
       p.prosecdef AS security_definer, p.proconfig AS configuracao,
       has_function_privilege('anon',p.oid,'EXECUTE') AS anon_executa,
       has_function_privilege('authenticated',p.oid,'EXECUTE') AS autenticado_executa
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname IN ('hub','connect','grid','safe','public') ORDER BY 1,2,3;
SELECT n.nspname,c.relname,t.tgname,pg_get_triggerdef(t.oid) FROM pg_trigger t
JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE NOT t.tgisinternal AND n.nspname IN ('hub','connect','grid','safe','public','auth') ORDER BY 1,2,3;
SELECT version,name FROM supabase_migrations.schema_migrations ORDER BY version;
SELECT (SELECT count(*) FROM auth.users) AS contas,(SELECT count(*) FROM hub.usuarios) AS perfis,
       (SELECT count(*) FROM auth.users a LEFT JOIN hub.usuarios u ON u.id=a.id WHERE u.id IS NULL) AS sem_perfil,
       (SELECT count(*) FROM connect.alunos) AS alunos,(SELECT count(*) FROM connect.frequencias) AS frequencias,
       (SELECT count(*) FROM grid.chamados) AS chamados,(SELECT count(*) FROM safe.autorizacoes) AS autorizacoes,
       (SELECT count(*) FROM hub.arquivos) AS arquivos;
COMMIT;
