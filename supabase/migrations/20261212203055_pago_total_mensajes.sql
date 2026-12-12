-- "Ya pagó todo" sobre una cuenta ya saldada o inexistente: mensaje claro en
-- lugar de "Escribe un valor mayor que cero".
create or replace function public.settle_in_full(p_obligation_id uuid, p_request_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_existing uuid;
  v_amount bigint;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  select s.id into v_existing from public.settlements s
  where s.org_id = v_me.org_id and s.request_id = p_request_id;
  if found then
    return v_existing;
  end if;

  -- Bloquear antes de leer el saldo: dos "Ya pagó todo" a la vez no pagan doble.
  perform 1 from public.obligations o
  where o.id = p_obligation_id and o.org_id = v_me.org_id and o.voided_at is null
  for update;
  if not found then
    raise exception 'No encontramos esa cuenta. Recarga la página.';
  end if;
  select o.amount_cop - private.paid_cop(o.id) into v_amount
  from public.obligations o where o.id = p_obligation_id and o.org_id = v_me.org_id;
  if v_amount <= 0 then
    raise exception 'Esa cuenta ya quedó pagada completa.';
  end if;

  return private.insert_settlement(
    v_me.org_id, v_me.role, p_obligation_id, v_amount, p_request_id,
    'Pago del saldo completo', 'transferencia', private.today_co()
  );
end;
$$;

revoke execute on function public.settle_in_full(uuid, uuid) from public, anon;
grant execute on function public.settle_in_full(uuid, uuid) to authenticated;
