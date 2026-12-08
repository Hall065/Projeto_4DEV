-- Candidato ensaiado. Executar somente após validar o backup e o papel privado do servidor.
BEGIN;
SET LOCAL lock_timeout = '4s';
DO $migration$
DECLARE
    rel text;
    client_role text;
    op text;
    target regclass;
BEGIN
    FOREACH rel IN ARRAY ARRAY['sessions','cache','cache_locks','jobs','job_batches',
        'failed_jobs','migrations','password_reset_tokens','personal_access_tokens']
    LOOP
        target := format('public.%I', rel)::regclass;
        EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE %s FROM PUBLIC, anon, authenticated', target);
        FOREACH client_role IN ARRAY ARRAY['anon','authenticated'] LOOP
            FOREACH op IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] LOOP
                IF has_table_privilege(client_role,target,op) THEN
                    RAISE EXCEPTION 'Privilégio herdado: % % %', client_role, op, target;
                END IF;
            END LOOP;
            FOREACH op IN ARRAY ARRAY['SELECT','INSERT','UPDATE','REFERENCES'] LOOP
                IF has_any_column_privilege(client_role,target,op) THEN
                    RAISE EXCEPTION 'Privilégio de coluna: % % %', client_role, op, target;
                END IF;
            END LOOP;
        END LOOP;
    END LOOP;
END
$migration$;
COMMIT;
