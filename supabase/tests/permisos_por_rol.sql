-- EXCAVAL · Pruebas de permisos por rol (Fases 2 a 5) y reglas de plata (D-054).
-- Corre contra la base de desarrollo con los datos de supabase/seed.sql y los tres
-- usuarios de prueba. Todo pasa dentro de una transacción que se deshace al final:
-- no deja rastro. Si algo falla, se detiene con "FALLO: …".
--
-- Cómo correrlo: pegar el archivo completo en el editor SQL de Supabase (o en
-- execute_sql). Resultado esperado: una fila "todas las pruebas pasaron".

begin;

create temp table t_ctx (k text primary key, v text) on commit drop;
insert into t_ctx
select 'owner', id::text from auth.users where email = 'socio.prueba@excaval.test'
union all select 'secretary', id::text from auth.users where email = 'secretaria.prueba@excaval.test'
union all select 'accountant', id::text from auth.users where email = 'contador.prueba@excaval.test'
union all select 'operator', id::text from auth.users where email = 'operario.prueba@excaval.test';
grant select on t_ctx to authenticated, anon;

-- Ayudante: ¿la sentencia falla con un mensaje que contiene `expected`?
create function pg_temp.expect_error(stmt text, expected text, label text)
returns void language plpgsql as $$
begin
  execute stmt;
  raise exception 'FALLO: % (se esperaba error "%")', label, expected;
exception when others then
  if sqlerrm like 'FALLO:%' then raise; end if;
  if position(lower(expected) in lower(sqlerrm)) = 0 then
    raise exception 'FALLO: % (error distinto: %)', label, sqlerrm;
  end if;
end $$;

create function pg_temp.act_as(who text)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', (select v from t_ctx where k = who), 'role', 'authenticated')::text, true);
end $$;
grant execute on function pg_temp.expect_error(text, text, text) to authenticated, anon;
grant execute on function pg_temp.act_as(text) to authenticated, anon;

-- ── Anónimo: no ve nada ─────────────────────────────────────────────────
set local role anon;
select pg_temp.expect_error('select count(*) from public.obligations', 'permission denied', 'anon lee obligaciones');
select pg_temp.expect_error($q$select public.create_expense('OTRO', 'x', 1, gen_random_uuid())$q$, 'permission denied', 'anon llama la API');
reset role;

-- ── Usuario sin empresa: no ve ni escribe ───────────────────────────────
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
do $$ begin
  if (select count(*) from public.obligations) <> 0 then raise exception 'FALLO: un extraño ve obligaciones'; end if;
end $$;
select pg_temp.expect_error($q$select public.create_expense('OTRO', 'x', 1, gen_random_uuid())$q$, 'no tiene acceso', 'extraño anota gasto');

-- ── Contador: solo lee ──────────────────────────────────────────────────
select pg_temp.act_as('accountant');
do $$ begin
  if (select count(*) from public.obligations) = 0 then raise exception 'FALLO: el contador no ve obligaciones'; end if;
  if (select count(*) from public.audit_events) < 0 then raise exception 'FALLO'; end if;
end $$;
select pg_temp.expect_error($q$select public.create_expense('OTRO', 'x', 1000, gen_random_uuid())$q$, 'rol no permite', 'contador anota gasto');
select pg_temp.expect_error($q$insert into public.parties (org_id, kind, name) select id, 'client', 'x' from public.organizations$q$, 'permission denied', 'contador inserta directo');
select pg_temp.expect_error($q$update public.obligations set amount_cop = 1$q$, 'permission denied', 'contador edita directo');

-- ── Secretaria ──────────────────────────────────────────────────────────
select pg_temp.act_as('secretary');
do $$
declare
  v_ob uuid;
  v_s uuid;
  v_req uuid := gen_random_uuid();
begin
  -- Anota un gasto: queda para revisión del socio (D-014, umbral 0).
  v_ob := public.create_expense('COMBUSTIBLE', 'ACPM prueba', 350000, v_req);
  select id into v_s from public.settlements where obligation_id = v_ob;
  if not (select needs_review from public.settlements where id = v_s) then
    raise exception 'FALLO: el pago de la secretaria no quedó para revisión';
  end if;
  -- Doble envío del mismo formulario: no duplica.
  if public.create_expense('COMBUSTIBLE', 'ACPM prueba', 350000, v_req) <> v_ob then
    raise exception 'FALLO: el reintento creó otro gasto';
  end if;
  if (select count(*) from public.obligations where concept = 'ACPM prueba') <> 1 then
    raise exception 'FALLO: gasto duplicado';
  end if;
  -- Deshacer lo propio recién hecho: sí.
  perform public.void_obligation(v_ob);
  if (select voided_at from public.obligations where id = v_ob) is null then
    raise exception 'FALLO: la secretaria no pudo deshacer su gasto';
  end if;
  -- Auditoría: quedó registro de crear y anular.
  if (select count(*) from public.audit_events where entity_id = v_ob::text) < 2 then
    raise exception 'FALLO: falta auditoría del gasto';
  end if;
end $$;
-- Deshacer algo viejo de otro: no; debe pedirlo.
select pg_temp.expect_error(
  $q$select public.void_obligation((select id from public.obligations where reference = 'FAC-0189'))$q$,
  'pide la anulación', 'secretaria anula factura vieja');
select pg_temp.expect_error(
  $q$select public.record_settlement((select id from public.obligations where reference = 'FAC-0189'), 99000000, gen_random_uuid())$q$,
  'mayor que lo que falta', 'abono mayor que el saldo');
select pg_temp.expect_error($q$select public.close_month('2026-11-01')$q$, 'rol no permite', 'secretaria cierra mes');
do $$ begin
  perform public.request_void('obligation', (select id from public.obligations where reference = 'FAC-0189'), 'Número equivocado');
end $$;

-- ── Socio ───────────────────────────────────────────────────────────────
select pg_temp.act_as('owner');
do $$
declare
  v_fac uuid := (select id from public.obligations where reference = 'FAC-0189');
  v_req uuid := gen_random_uuid();
  v_s1 uuid;
  v_rios uuid := (select id from public.parties where name = 'Sebastián Ríos');
  v_rd uuid := (select id from public.machines where code = 'RD-01');
begin
  -- "Ya pagó todo": salda, y el reintento devuelve el mismo pago.
  v_s1 := public.settle_in_full(v_fac, v_req);
  if public.settle_in_full(v_fac, v_req) <> v_s1 then raise exception 'FALLO: reintento de pago total duplicó'; end if;
  if (select balance_cop from public.obligation_balances where id = v_fac) <> 0 then
    raise exception 'FALLO: la factura no quedó en cero';
  end if;
  -- Otro "Ya pagó todo" (otro intento) sobre la factura saldada: mensaje claro.
  begin
    perform public.settle_in_full(v_fac, gen_random_uuid());
    raise exception 'FALLO: pagó una factura ya saldada';
  exception when others then
    if sqlerrm like 'FALLO:%' or sqlerrm not like '%ya quedó pagada%' then raise; end if;
  end;
  -- Deshacer: el saldo vuelve.
  perform public.reverse_settlement(v_s1);
  if (select balance_cop from public.obligation_balances where id = v_fac) <> 14680000 then
    raise exception 'FALLO: el reverso no devolvió el saldo';
  end if;

  -- Nómina: una vez por quincena.
  perform public.pay_payroll(v_rios, '2026-10-01', gen_random_uuid());
  begin
    perform public.pay_payroll(v_rios, '2026-10-01', gen_random_uuid());
    raise exception 'FALLO: pagó dos veces la misma quincena';
  exception when others then
    if sqlerrm like 'FALLO:%' or sqlerrm not like '%ya se le pagó%' then raise; end if;
  end;

  -- Taller: entra, se anota el gasto, y al salir se cierra la parada.
  perform public.start_maintenance(v_rd, 'Cambio de rodamientos', 3, 900000, true, gen_random_uuid());
  if (select status from public.machines where id = v_rd) <> 'MAINTENANCE' then raise exception 'FALLO: no entró al taller'; end if;
  perform public.set_machine_status(v_rd, 'AVAILABLE');
  if exists (select 1 from public.maintenance_records where machine_id = v_rd and finished_on is null) then
    raise exception 'FALLO: la parada no se cerró';
  end if;

  -- Aprobar la anulación que pidió la secretaria.
  perform public.decide_void_request((select id from public.void_requests where decided_at is null limit 1), true);
  if (select voided_at from public.obligations where id = v_fac) is null then
    raise exception 'FALLO: la anulación aprobada no se aplicó';
  end if;

  -- Cierre de mes: nada nuevo con fecha de un mes cerrado.
  perform public.close_month('2026-11-01');
end $$;
select pg_temp.expect_error(
  $q$select public.create_receivable((select id from public.parties where name = 'Vialpisos Ltda.'), 'Prueba', 1000, '2026-11-10', '2026-11-20')$q$,
  'mes ya está cerrado', 'escribir en mes cerrado');
select pg_temp.expect_error($q$select public.close_month('2026-12-01')$q$, 'ya terminaron', 'cerrar el mes en curso');

-- ── Fase 3: algo por pagar, aprobación (D-014) y repeticiones (D-008) ───
select pg_temp.act_as('secretary');
create temp table t_f3 (k text primary key, v uuid) on commit drop;
grant all on t_f3 to authenticated;
do $$
declare
  v_ob uuid;
begin
  -- La secretaria anota una cuota mensual: queda por aprobar, con cuotas a 45 días.
  v_ob := public.create_payable('PARQUEADERO', 'Parqueadero prueba', 250000, current_date + 3,
                                gen_random_uuid(), null, null, null, 'monthly');
  insert into t_f3 values ('cuota', v_ob);
  if not (select needs_approval and approved_at is null from public.obligations where id = v_ob) then
    raise exception 'FALLO: la cuota de la secretaria no quedó por aprobar';
  end if;
  if (select count(*) from public.obligations o
      where o.recurrence_id = (select recurrence_id from public.obligations where id = v_ob)) < 2 then
    raise exception 'FALLO: no se generaron las cuotas de los próximos 45 días';
  end if;
end $$;
select pg_temp.expect_error(
  $q$select public.record_settlement((select v from t_f3 where k = 'cuota'), 1000, gen_random_uuid())$q$,
  'debe aprobar', 'secretaria paga lo no aprobado');
select pg_temp.expect_error($q$select public.approve_obligation((select v from t_f3 where k = 'cuota'))$q$, 'rol no permite', 'secretaria se aprueba sola');
select pg_temp.act_as('accountant');
select pg_temp.expect_error($q$select public.create_payable('OTRO', 'x', 1000, current_date, gen_random_uuid())$q$, 'rol no permite', 'contador anota por pagar');
select pg_temp.act_as('owner');
do $$
declare
  v_ob uuid := (select v from t_f3 where k = 'cuota');
  v_other uuid;
begin
  perform public.approve_obligation(v_ob);
  if exists (select 1 from public.obligations o
             where o.recurrence_id = (select recurrence_id from public.obligations where id = v_ob)
               and o.approved_at is null) then
    raise exception 'FALLO: aprobar no aprobó toda la serie';
  end if;
  -- Rechazo: queda anulada con el motivo.
  v_other := public.create_payable('SERVICIOS', 'Internet', 180000, current_date + 5, gen_random_uuid());
  -- Lo anotó un socio: ya está aprobado y no se puede "rechazar".
  begin
    perform public.reject_obligation(v_other, 'no');
    raise exception 'FALLO: se rechazó algo que no esperaba aprobación';
  exception when others then
    if sqlerrm like 'FALLO:%' or sqlerrm not like '%no está esperando%' then raise; end if;
  end;
end $$;
select pg_temp.act_as('secretary');
do $$
declare
  v_ob uuid := public.create_payable('SERVICIOS', 'Plan celular', 90000, current_date + 5, gen_random_uuid());
begin
  insert into t_f3 values ('rechazar', v_ob);
end $$;
select pg_temp.act_as('owner');
select public.reject_obligation((select v from t_f3 where k = 'rechazar'), 'Ese plan ya se canceló');
do $$ begin
  if not (select rejected and voided_at is not null and void_reason = 'Ese plan ya se canceló'
          from public.obligations where id = (select v from t_f3 where k = 'rechazar')) then
    raise exception 'FALLO: el rechazo no anuló con el motivo';
  end if;
end $$;

-- ── Fase 5: el operario no ve plata y solo toca su máquina (D-038) ──────
select pg_temp.act_as('operator');
do $$ begin
  if (select count(*) from public.obligations) <> 0 then raise exception 'FALLO: el operario ve cuentas'; end if;
  if (select count(*) from public.settlements) <> 0 then raise exception 'FALLO: el operario ve pagos'; end if;
  if (select count(*) from public.parties) <> 0 then raise exception 'FALLO: el operario ve clientes y nómina'; end if;
  if (select count(*) from public.machines) <> 1 then raise exception 'FALLO: el operario ve otras máquinas'; end if;
  -- Anotar sí puede; bajar respecto a un día anterior no. Fechas de hace 10 años: antes de cualquier lectura real.
  perform public.record_meter_reading((select id from public.machines limit 1), 10, current_date - 3650);
end $$;
select pg_temp.expect_error(
  $q$select public.record_meter_reading((select id from public.machines limit 1), 5, current_date - 3640)$q$,
  'menor que la anterior', 'operario baja el horómetro');
select pg_temp.expect_error($q$select public.create_expense('OTRO', 'x', 1, gen_random_uuid())$q$, 'rol no permite', 'operario anota gasto de oficina');
select pg_temp.expect_error(
  $q$select public.add_machine_document((select id from public.machines limit 1), 'SOAT', current_date)$q$,
  'rol no permite', 'operario agrega documento');
select pg_temp.act_as('owner');
select pg_temp.expect_error(
  $q$select public.record_meter_reading((select id from public.machines where code = 'EX-01'), 5, current_date - 5)$q$,
  'menor que la anterior', 'socio baja el horómetro');

-- ── Revisión general (D-054) ────────────────────────────────────────────
select pg_temp.act_as('secretary');
create temp table t_rev (k text primary key, v uuid) on commit drop;
grant all on t_rev to authenticated;
do $$
declare
  v_mes date := (date_trunc('month', (now() at time zone 'America/Bogota')::date) - interval '3 months')::date;
  v_ob uuid;
begin
  -- Gasto deshecho por la secretaria: no puede trabar el cierre de ese mes.
  perform public.void_obligation(
    public.create_expense('OTRO', 'Deshecho prueba', 1000, gen_random_uuid(), p_occurred_on => v_mes + 3));
  -- Algo por pagar anulado antes de que el socio lo apruebe.
  v_ob := public.create_payable('OTRO', 'Anulado prueba', 1000, current_date + 3, gen_random_uuid());
  perform public.void_obligation(v_ob);
  insert into t_rev values ('anulado', v_ob);
  -- Quincena vieja pagada por la secretaria: el socio la va a anular.
  v_ob := public.pay_payroll((select id from public.parties where name = 'Sebastián Ríos'), '2025-03-01', gen_random_uuid());
  insert into t_rev values ('sueldo', v_ob);
end $$;

select pg_temp.act_as('owner');
select pg_temp.expect_error(
  $q$select public.approve_obligation((select v from t_rev where k = 'anulado'))$q$,
  'no está esperando', 'aprobar algo ya anulado');
do $$
declare
  v_mes date := (date_trunc('month', (now() at time zone 'America/Bogota')::date) - interval '3 months')::date;
  v_rios uuid := (select id from public.parties where name = 'Sebastián Ríos');
  v_ob uuid := (select v from t_rev where k = 'sueldo');
  v_rd uuid := (select id from public.machines where code = 'RD-01');
begin
  -- Anular el pago de un sueldo libera la quincena y no deja una cuenta vencida.
  perform public.reverse_settlement((select id from public.settlements where obligation_id = v_ob), 'Valor equivocado');
  if (select voided_at from public.obligations where id = v_ob) is null then
    raise exception 'FALLO: anular el sueldo dejó la cuenta abierta';
  end if;
  perform public.pay_payroll(v_rios, '2025-03-01', gen_random_uuid());

  -- Factura de hoy con abono de un mes que después se cierra: ya no se puede anular.
  v_ob := public.create_receivable((select id from public.parties where name = 'Vialpisos Ltda.'), 'Mes cerrado prueba',
                                   5000, (now() at time zone 'America/Bogota')::date, (now() at time zone 'America/Bogota')::date + 5);
  perform public.record_settlement(v_ob, 2000, gen_random_uuid(), null, 'efectivo', v_mes + 5);
  perform public.close_month(v_mes);
  update pg_temp.t_rev set v = v_ob where k = 'sueldo';

  -- Una máquina no entra dos veces al taller.
  perform public.start_maintenance(v_rd, 'Primera parada', 2, 0, false, gen_random_uuid());
end $$;
select pg_temp.expect_error($q$select public.void_obligation((select v from t_rev where k = 'sueldo'))$q$,
  'mes ya está cerrado', 'anular una factura con abonos en un mes cerrado');
select pg_temp.expect_error(
  $q$select public.start_maintenance((select id from public.machines where code = 'RD-01'), 'Segunda parada', 2, 0, false, gen_random_uuid())$q$,
  'ya está en el taller', 'máquina dos veces en el taller');

-- El operario no lee los datos de la empresa.
select pg_temp.act_as('operator');
do $$ begin
  if (select count(*) from public.organizations) <> 0 then raise exception 'FALLO: el operario ve los datos de la empresa'; end if;
end $$;

-- Una cuenta por pagar normal: anular su pago la deja pendiente otra vez, no la anula.
-- (Aquí todo es una sola transacción: se atrasa created_at para que la cuenta sea "de antes".)
reset role;
select pg_temp.act_as('owner');
do $$
declare
  v_ob uuid := public.create_payable('OTRO', 'Por pagar prueba', 5000, (now() at time zone 'America/Bogota')::date + 3, gen_random_uuid());
begin
  update public.obligations set created_at = created_at - interval '1 hour' where id = v_ob;
  perform public.reverse_settlement(public.settle_in_full(v_ob, gen_random_uuid()), 'Valor equivocado');
  -- La vista no trae lo anulado: si se anuló, esto da null.
  if (select balance_cop from public.obligation_balances where id = v_ob) is distinct from 5000 then
    raise exception 'FALLO: anular un pago normal cambió la cuenta';
  end if;
end $$;

reset role;
select 'todas las pruebas pasaron' as resultado;
rollback;
