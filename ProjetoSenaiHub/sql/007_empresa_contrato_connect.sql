BEGIN;

CREATE OR REPLACE VIEW public.connect_contracts WITH (security_invoker='true') AS
 SELECT id,
    aluno_id AS connect_student_id,
    contract_type,
    weekly_hours,
    data_inicio AS start_date,
    COALESCE(data_fim, data_termino) AS end_date,
    monthly_value,
    COALESCE(company_name, empresa_nome) AS company_name,
    COALESCE(company_email, email_empresa) AS company_email,
    public.senai_hub_active_status(status) AS status,
    created_at,
    updated_at,
    empresa_id AS company_id
   FROM connect.contratos_alunos;

CREATE OR REPLACE FUNCTION public.connect_contracts_compat_iud() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
declare
  v_id uuid;
begin
  if tg_op = 'DELETE' then
    delete from connect.contratos_alunos where id = old.id;
    return old;
  end if;

  if tg_op = 'INSERT' then
    insert into connect.contratos_alunos (
      id, aluno_id, empresa_id, contract_type, weekly_hours, data_inicio, data_fim, data_termino, monthly_value,
      company_name, empresa_nome, company_email, email_empresa, status, created_at, updated_at
    )
    values (
      coalesce(new.id, gen_random_uuid()),
      new.connect_student_id, new.company_id, coalesce(new.contract_type, 'estagio'), new.weekly_hours, new.start_date, new.end_date, new.end_date,
      coalesce(new.monthly_value, 0), new.company_name, new.company_name, new.company_email, new.company_email,
      coalesce(new.status, 'active'), coalesce(new.created_at, now()), coalesce(new.updated_at, now())
    )
    returning id, empresa_nome, email_empresa into v_id, new.company_name, new.company_email;
  else
    update connect.contratos_alunos
       set aluno_id = new.connect_student_id,
           empresa_id = new.company_id,
           contract_type = coalesce(new.contract_type, 'estagio'),
           weekly_hours = new.weekly_hours,
           data_inicio = new.start_date,
           data_fim = new.end_date,
           data_termino = new.end_date,
           monthly_value = coalesce(new.monthly_value, 0),
           company_name = new.company_name,
           empresa_nome = new.company_name,
           company_email = new.company_email,
           email_empresa = new.company_email,
           status = coalesce(new.status, 'active'),
           updated_at = now(),
           atualizado_em = now()
     where id = old.id
     returning id, empresa_nome, email_empresa into v_id, new.company_name, new.company_email;
  end if;

  new.id := v_id;
  return new;
end;
$$;

CREATE OR REPLACE FUNCTION connect.sync_contract_company() RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    registered_company connect.empresas%ROWTYPE;
BEGIN
    IF NEW.empresa_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.empresa_id IS DISTINCT FROM OLD.empresa_id) THEN
        SELECT * INTO registered_company FROM connect.empresas WHERE id = NEW.empresa_id;
        IF FOUND THEN
            NEW.empresa_nome := registered_company.nome;
            NEW.company_name := registered_company.nome;
            IF TG_OP = 'INSERT' THEN
                NEW.email_empresa := COALESCE(NEW.email_empresa, NEW.company_email, registered_company.email);
            ELSIF NEW.email_empresa IS NOT DISTINCT FROM OLD.email_empresa THEN
                NEW.email_empresa := registered_company.email;
            END IF;
            NEW.company_email := NEW.email_empresa;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION connect.sync_contract_company() FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS contratos_sync_company ON connect.contratos_alunos;
CREATE TRIGGER contratos_sync_company
BEFORE INSERT OR UPDATE OF empresa_id ON connect.contratos_alunos
FOR EACH ROW EXECUTE FUNCTION connect.sync_contract_company();

COMMIT;
