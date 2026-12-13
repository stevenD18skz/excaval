-- "Anotar gasto" con fecha (agy §4a: "Hoy · Transferencia · Cambiar"). El gasto de
-- contado puede ser de días anteriores; nunca futuro ni de un mes cerrado.
create function private.insert_cash_expense_on(
  p_org uuid, p_role public.app_role, p_category public.expense_category, p_concept text,
  p_amount bigint, p_request_id uuid, p_machine_id uuid, p_party_id uuid,
  p_paper_support boolean, p_method public.payment_method, p_payroll_period daterange, p_day date
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_day date := coalesce(p_day, private.today_co());
  v_existing uuid;
  v_ob public.obligations;
begin
  if p_request_id is null then
    raise exception 'Falta el identificador del envío.';
  end if;
  select s.obligation_id into v_existing
  from public.settlements s where s.org_id = p_org and s.request_id = p_request_id;
  if found then
    return v_existing;
  end if;

  if v_day > private.today_co() then
    raise exception 'La fecha no puede ser futura.';
  end if;
  if p_concept is null or length(trim(p_concept)) = 0 then
    raise exception 'Escribe qué se pagó.';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Escribe un valor mayor que cero.';
  end if;
  if p_machine_id is not null and not exists (
    select 1 from public.machines m where m.id = p_machine_id and m.org_id = p_org
  ) then
    raise exception 'No encontramos esa máquina.';
  end if;
  if p_party_id is not null and not exists (
    select 1 from public.parties p where p.id = p_party_id and p.org_id = p_org
  ) then
    raise exception 'No encontramos esa persona o empresa.';
  end if;
  perform private.assert_month_open(p_org, v_day);

  insert into public.obligations (
    org_id, direction, party_id, machine_id, category, concept, amount_cop,
    issued_on, due_on, payroll_period, paper_support, created_by
  ) values (
    p_org, 'payable', p_party_id, p_machine_id, p_category, trim(p_concept), p_amount,
    v_day, v_day, p_payroll_period, coalesce(p_paper_support, false), (select auth.uid())
  )
  returning * into v_ob;

  perform private.audit(p_org, 'obligation', v_ob.id, 'create', null, to_jsonb(v_ob));
  perform private.insert_settlement(
    p_org, p_role, v_ob.id, p_amount, p_request_id, null, p_method, v_day
  );
  return v_ob.id;
end;
$$;

create or replace function private.insert_cash_expense(
  p_org uuid, p_role public.app_role, p_category public.expense_category, p_concept text,
  p_amount bigint, p_request_id uuid, p_machine_id uuid, p_party_id uuid,
  p_paper_support boolean, p_method public.payment_method, p_payroll_period daterange
)
returns uuid
language sql
set search_path = ''
as $$
  select private.insert_cash_expense_on(
    p_org, p_role, p_category, p_concept, p_amount, p_request_id, p_machine_id, p_party_id,
    p_paper_support, p_method, p_payroll_period, null
  );
$$;

drop function public.create_expense(public.expense_category, text, bigint, uuid, uuid, boolean, uuid, public.payment_method);
create function public.create_expense(
  p_category public.expense_category,
  p_concept text,
  p_amount_cop bigint,
  p_request_id uuid,
  p_machine_id uuid default null,
  p_paper_support boolean default false,
  p_party_id uuid default null,
  p_method public.payment_method default 'efectivo',
  p_occurred_on date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  if p_category = 'SUELDO' then
    raise exception 'Los sueldos se pagan desde Nómina.';
  end if;
  return private.insert_cash_expense_on(
    v_me.org_id, v_me.role, p_category, p_concept, p_amount_cop, p_request_id,
    p_machine_id, p_party_id, p_paper_support, p_method, null, p_occurred_on
  );
end;
$$;

revoke execute on function public.create_expense(public.expense_category, text, bigint, uuid, uuid, boolean, uuid, public.payment_method, date) from public, anon;
grant execute on function public.create_expense(public.expense_category, text, bigint, uuid, uuid, boolean, uuid, public.payment_method, date) to authenticated;
revoke execute on function private.insert_cash_expense_on(uuid, public.app_role, public.expense_category, text, bigint, uuid, uuid, uuid, boolean, public.payment_method, daterange, date) from public, anon, authenticated;
