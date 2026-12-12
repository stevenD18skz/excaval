-- EXCAVAL · Datos de ejemplo SOLO para el proyecto de desarrollo.
-- Generado desde src/lib/excaval/seed-data.ts el 2026-12-12.
-- Requiere el usuario socio.prueba@excaval.test. Nunca correr en producción.
do $seed$
declare
  v_org uuid;
  v_owner uuid := (select id from auth.users where email = 'socio.prueba@excaval.test');
begin
  if v_owner is null then raise exception 'Falta el usuario socio.prueba@excaval.test'; end if;
  if exists (select 1 from public.organizations) then raise exception 'La base ya tiene datos'; end if;

  insert into public.organizations (name) values ('EXCAVAL S.A.S.') returning id into v_org;
  insert into public.memberships (org_id, user_id, role, display_name)
  select v_org, u.id, r.role::public.app_role, r.name
  from (values ('socio.prueba@excaval.test', 'owner', 'Socio de prueba'),
               ('secretaria.prueba@excaval.test', 'secretary', 'Secretaria de prueba'),
               ('contador.prueba@excaval.test', 'accountant', 'Contador de prueba')) r(email, role, name)
  join auth.users u on u.email = r.email;

  -- Clientes y operarios
  create temp table seed_party (key text primary key, id uuid) on commit drop;
  with p as (insert into public.parties (org_id, kind, name, contact_name, phone) values (v_org, 'client', 'Constructora Andina S.A.S.', 'Carlos Restrepo', '314 552 8890') returning id) insert into seed_party select 'andina', id from p;
  with p as (insert into public.parties (org_id, kind, name, contact_name, phone) values (v_org, 'client', 'Municipio de Rionegro', 'Marcela Duque', '301 447 2210') returning id) insert into seed_party select 'rionegro', id from p;
  with p as (insert into public.parties (org_id, kind, name, contact_name, phone) values (v_org, 'client', 'Urbanizadora La Ceja', 'Fernando Gómez', '310 890 4471') returning id) insert into seed_party select 'ceja', id from p;
  with p as (insert into public.parties (org_id, kind, name, contact_name, phone) values (v_org, 'client', 'Vialpisos Ltda.', 'Diana Correa', '300 118 5523') returning id) insert into seed_party select 'vialpisos', id from p;
  with p as (insert into public.parties (org_id, kind, name, contact_name, phone) values (v_org, 'client', 'Inversiones Guarné', 'Julián Zapata', '312 664 9081') returning id) insert into seed_party select 'guarne', id from p;
  with p as (insert into public.parties (org_id, kind, name, job_title, payroll_amount_cop) values (v_org, 'worker', 'Jhon Muñoz', 'Operario excavadora EX-01', 2600000) returning id) insert into seed_party select 'op-munoz', id from p;
  with p as (insert into public.parties (org_id, kind, name, job_title, payroll_amount_cop) values (v_org, 'worker', 'Andrés Ceballos', 'Operario retroexcavadora RX-01', 2450000) returning id) insert into seed_party select 'op-ceballos', id from p;
  with p as (insert into public.parties (org_id, kind, name, job_title, payroll_amount_cop) values (v_org, 'worker', 'Wilmer Ospina', 'Operario volqueta VQ-02', 1980000) returning id) insert into seed_party select 'op-ospina', id from p;
  with p as (insert into public.parties (org_id, kind, name, job_title, payroll_amount_cop) values (v_org, 'worker', 'Sebastián Ríos', 'Operario rodillo RD-01', 1850000) returning id) insert into seed_party select 'op-rios', id from p;
  with p as (insert into public.parties (org_id, kind, name, job_title, payroll_amount_cop) values (v_org, 'worker', 'Camilo Vélez', 'Operario motoniveladora MN-01', 2120000) returning id) insert into seed_party select 'op-velez', id from p;
  -- Flota
  insert into public.machines (org_id, code, name, type, status, assigned_party_id, location, meter_reading, meter_unit, specs, suggested_rate_cop, public_description, sort_order, updated_by)
  values (v_org, 'EX-01', 'Excavadora CAT 320D', 'Excavadora de orugas', 'WORKING', (select id from seed_party where key = 'andina'), 'Vía Rionegro–La Ceja · K12+400', 14820, 'h', '[{"label":"Potencia","value":"121 kW (162 HP)"},{"label":"Peso operativo","value":"20.300 kg"},{"label":"Capacidad de cucharón","value":"1,19 m³"},{"label":"Alcance máx. de excavación","value":"9,9 m"},{"label":"Año","value":"2019"}]'::jsonb, 120000, 'Excavadora de orugas de gran capacidad, ideal para excavación profunda, movimiento de tierra y demolición controlada en obras de infraestructura vial.', 0, v_owner);
  insert into public.machines (org_id, code, name, type, status, assigned_party_id, location, meter_reading, meter_unit, specs, suggested_rate_cop, public_description, sort_order, updated_by)
  values (v_org, 'RX-01', 'Retroexcavadora CASE 580', 'Retroexcavadora', 'WORKING', (select id from seed_party where key = 'ceja'), 'Urbanización La Ceja · Etapa 2', 9410, 'h', '[{"label":"Potencia","value":"74 kW (99 HP)"},{"label":"Peso operativo","value":"7.700 kg"},{"label":"Profundidad de excavación","value":"4,3 m"},{"label":"Capacidad de cargador frontal","value":"1,03 m³"},{"label":"Año","value":"2020"}]'::jsonb, 120000, 'Retroexcavadora versátil 2 en 1 — cargador frontal y brazo excavador — perfecta para obras urbanas, zanjeo y urbanizaciones por etapas.', 1, v_owner);
  insert into public.machines (org_id, code, name, type, status, assigned_party_id, location, meter_reading, meter_unit, specs, suggested_rate_cop, public_description, sort_order, updated_by)
  values (v_org, 'VQ-01', 'Volqueta Kenworth 750', 'Volqueta doble troque', 'WORKING', (select id from seed_party where key = 'vialpisos'), 'Cantera El Peñol', 186400, 'km', '[{"label":"Capacidad de carga","value":"14 m³"},{"label":"Peso bruto vehicular","value":"30.000 kg"},{"label":"Motor","value":"400 HP"},{"label":"Configuración de ejes","value":"3 ejes (doble troque)"},{"label":"Año","value":"2018"}]'::jsonb, 90000, 'Volqueta doble troque de alta capacidad para transporte de material de cantera, escombro y llenos en grandes volúmenes.', 2, v_owner);
  insert into public.machines (org_id, code, name, type, status, assigned_party_id, location, meter_reading, meter_unit, specs, suggested_rate_cop, public_description, sort_order, updated_by)
  values (v_org, 'VQ-02', 'Volqueta International 4300', 'Volqueta sencilla', 'MAINTENANCE', null, 'Taller Rionegro', 142900, 'km', '[{"label":"Capacidad de carga","value":"7 m³"},{"label":"Peso bruto vehicular","value":"15.000 kg"},{"label":"Motor","value":"230 HP"},{"label":"Configuración de ejes","value":"2 ejes (sencilla)"},{"label":"Año","value":"2016"}]'::jsonb, 85000, 'Volqueta sencilla ágil para obra urbana y transporte de material en vías de acceso restringido.', 3, v_owner);
  insert into public.machines (org_id, code, name, type, status, assigned_party_id, location, meter_reading, meter_unit, specs, suggested_rate_cop, public_description, sort_order, updated_by)
  values (v_org, 'RD-01', 'Rodillo BOMAG BW 213', 'Rodillo compactador', 'AVAILABLE', null, 'Patio de máquinas Rionegro', 6230, 'h', '[{"label":"Peso operativo","value":"12.700 kg"},{"label":"Ancho de rodillo","value":"2,13 m"},{"label":"Frecuencia de vibración","value":"30 Hz"},{"label":"Potencia","value":"100 kW (134 HP)"},{"label":"Año","value":"2021"}]'::jsonb, 150000, 'Rodillo compactador liso para bases, sub-bases y capas asfálticas — control de vibración de alta precisión.', 4, v_owner);
  insert into public.machines (org_id, code, name, type, status, assigned_party_id, location, meter_reading, meter_unit, specs, suggested_rate_cop, public_description, sort_order, updated_by)
  values (v_org, 'MN-01', 'Motoniveladora CAT 120K', 'Motoniveladora', 'WORKING', (select id from seed_party where key = 'rionegro'), 'Vía municipal K3+100', 11050, 'h', '[{"label":"Potencia","value":"125 kW (168 HP)"},{"label":"Peso operativo","value":"14.700 kg"},{"label":"Ancho de la cuchilla","value":"3,7 m"},{"label":"Año","value":"2019"}]'::jsonb, 150000, 'Motoniveladora de precisión para conformación y nivelación de vías, terraplenes y placas de urbanización.', 5, v_owner);
  insert into public.machines (org_id, code, name, type, status, assigned_party_id, location, meter_reading, meter_unit, specs, suggested_rate_cop, public_description, sort_order, updated_by)
  values (v_org, 'CG-01', 'Cargador CAT 950M', 'Cargador de ruedas', 'AVAILABLE', null, 'Patio de máquinas Rionegro', 8760, 'h', '[{"label":"Potencia","value":"179 kW (240 HP)"},{"label":"Peso operativo","value":"18.500 kg"},{"label":"Capacidad de cucharón","value":"2,7 m³"},{"label":"Año","value":"2020"}]'::jsonb, 110000, 'Cargador de ruedas para descapote, cargue de material y patio — ciclos rápidos y gran capacidad de cucharón.', 6, v_owner);
  insert into public.machines (org_id, code, name, type, status, assigned_party_id, location, meter_reading, meter_unit, specs, suggested_rate_cop, public_description, sort_order, updated_by)
  values (v_org, 'EX-02', 'Excavadora CAT 313', 'Excavadora de orugas', 'MAINTENANCE', null, 'Taller Rionegro', 18230, 'h', '[{"label":"Potencia","value":"68 kW (91 HP)"},{"label":"Peso operativo","value":"13.700 kg"},{"label":"Capacidad de cucharón","value":"0,52 m³"},{"label":"Alcance máx. de excavación","value":"7,7 m"},{"label":"Año","value":"2017"}]'::jsonb, 100000, 'Excavadora compacta de orugas, ágil en espacios reducidos — zanjeo, redes y obra urbana.', 7, v_owner);
  -- Facturas (cuentas por cobrar) y sus abonos
  insert into public.obligations (org_id, direction, party_id, machine_id, concept, reference, amount_cop, issued_on, due_on, paper_support, created_by, created_at)
  values (v_org, 'receivable', (select id from seed_party where key = 'andina'), (select id from public.machines where org_id = v_org and code = 'EX-01'), 'Alquiler excavadora EX-01 · 240 h · Vía Rionegro–La Ceja', 'FAC-0182', 28400000, '2026-11-12', '2026-11-30', true, v_owner, '2026-11-12'::date);
  insert into public.obligations (org_id, direction, party_id, machine_id, concept, reference, amount_cop, issued_on, due_on, paper_support, created_by, created_at)
  values (v_org, 'receivable', (select id from seed_party where key = 'rionegro'), (select id from public.machines where org_id = v_org and code = 'MN-01'), 'Nivelación de vía · motoniveladora MN-01 · 96 h', 'FAC-0189', 14680000, '2026-12-04', '2026-12-14', false, v_owner, '2026-12-04'::date);
  insert into public.obligations (org_id, direction, party_id, machine_id, concept, reference, amount_cop, issued_on, due_on, paper_support, created_by, created_at)
  values (v_org, 'receivable', (select id from seed_party where key = 'ceja'), (select id from public.machines where org_id = v_org and code = 'VQ-02'), 'Transporte de material · volqueta VQ-02 · 38 viajes', 'FAC-0191', 11000000, '2026-12-06', '2026-12-16', false, v_owner, '2026-12-06'::date);
  insert into public.obligations (org_id, direction, party_id, machine_id, concept, reference, amount_cop, issued_on, due_on, paper_support, created_by, created_at)
  values (v_org, 'receivable', (select id from seed_party where key = 'vialpisos'), (select id from public.machines where org_id = v_org and code = 'RD-01'), 'Compactación con rodillo RD-01 · 60 h', 'FAC-0176', 9200000, '2026-11-24', '2026-12-08', true, v_owner, '2026-11-24'::date);
  insert into public.obligations (org_id, direction, party_id, machine_id, concept, reference, amount_cop, issued_on, due_on, paper_support, created_by, created_at)
  values (v_org, 'receivable', (select id from seed_party where key = 'andina'), (select id from public.machines where org_id = v_org and code = 'RX-01'), 'Alquiler retroexcavadora RX-01 · 180 h', 'FAC-0170', 21500000, '2026-11-19', '2026-12-03', true, v_owner, '2026-11-19'::date);
  insert into public.obligations (org_id, direction, party_id, machine_id, concept, reference, amount_cop, issued_on, due_on, paper_support, created_by, created_at)
  values (v_org, 'receivable', (select id from seed_party where key = 'guarne'), (select id from public.machines where org_id = v_org and code = 'CG-01'), 'Cargador CG-01 · descapote 500 m³', 'FAC-0164', 7620000, '2026-11-17', '2026-12-01', true, v_owner, '2026-11-17'::date);
  insert into public.obligations (org_id, direction, party_id, machine_id, concept, reference, amount_cop, issued_on, due_on, paper_support, created_by, created_at)
  values (v_org, 'receivable', (select id from seed_party where key = 'ceja'), (select id from public.machines where org_id = v_org and code = 'RX-01'), 'Retroexcavadora RX-01 · redes de acueducto · 150 h', 'FAC-0158', 18900000, '2026-11-02', '2026-11-17', true, v_owner, '2026-11-02'::date);
  insert into public.obligations (org_id, direction, party_id, machine_id, concept, reference, amount_cop, issued_on, due_on, paper_support, created_by, created_at)
  values (v_org, 'receivable', (select id from seed_party where key = 'rionegro'), (select id from public.machines where org_id = v_org and code = 'MN-01'), 'Motoniveladora MN-01 · mantenimiento de vías veredales · 90 h', 'FAC-0151', 12400000, '2026-11-01', '2026-11-20', true, v_owner, '2026-11-01'::date);
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, note, recorded_by, request_id, created_at)
  values (v_org, (select id from public.obligations where org_id = v_org and reference = 'FAC-0182'), 10000000, '2026-12-05', 'transferencia', 'Anticipo a 30 días', v_owner, gen_random_uuid(), '2026-12-05'::date);
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, note, recorded_by, request_id, created_at)
  values (v_org, (select id from public.obligations where org_id = v_org and reference = 'FAC-0191'), 5000000, '2026-12-11', 'transferencia', 'Primer abono', v_owner, gen_random_uuid(), '2026-12-11'::date);
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, note, recorded_by, request_id, created_at)
  values (v_org, (select id from public.obligations where org_id = v_org and reference = 'FAC-0176'), 9200000, '2026-12-08', 'transferencia', 'Pago total · transferencia', v_owner, gen_random_uuid(), '2026-12-08'::date);
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, note, recorded_by, request_id, created_at)
  values (v_org, (select id from public.obligations where org_id = v_org and reference = 'FAC-0170'), 21500000, '2026-12-06', 'transferencia', 'Pago total · transferencia', v_owner, gen_random_uuid(), '2026-12-06'::date);
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, note, recorded_by, request_id, created_at)
  values (v_org, (select id from public.obligations where org_id = v_org and reference = 'FAC-0164'), 7620000, '2026-12-05', 'efectivo', 'Pago total · efectivo', v_owner, gen_random_uuid(), '2026-12-05'::date);
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, note, recorded_by, request_id, created_at)
  values (v_org, (select id from public.obligations where org_id = v_org and reference = 'FAC-0158'), 18900000, '2026-11-16', 'transferencia', 'Pago total · transferencia', v_owner, gen_random_uuid(), '2026-11-16'::date);
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, note, recorded_by, request_id, created_at)
  values (v_org, (select id from public.obligations where org_id = v_org and reference = 'FAC-0151'), 12400000, '2026-11-25', 'transferencia', 'Pago total · transferencia', v_owner, gen_random_uuid(), '2026-11-25'::date);
  -- Gastos de contado: obligación + movimiento
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', (select id from seed_party where key = 'op-munoz'), null, 'SUELDO', 'Sueldo · Jhon Muñoz', 2600000, '2026-12-12', '2026-12-12', daterange('2026-12-01', '2026-12-15'::date + 1), false, v_owner, '2026-12-12'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 2600000, '2026-12-12', 'efectivo', v_owner, gen_random_uuid(), '2026-12-12'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', (select id from seed_party where key = 'op-ceballos'), null, 'SUELDO', 'Sueldo · Andrés Ceballos', 2450000, '2026-12-12', '2026-12-12', daterange('2026-12-01', '2026-12-15'::date + 1), false, v_owner, '2026-12-12'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 2450000, '2026-12-12', 'efectivo', v_owner, gen_random_uuid(), '2026-12-12'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', (select id from seed_party where key = 'op-ospina'), null, 'SUELDO', 'Sueldo · Wilmer Ospina', 1980000, '2026-12-12', '2026-12-12', daterange('2026-12-01', '2026-12-15'::date + 1), false, v_owner, '2026-12-12'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 1980000, '2026-12-12', 'efectivo', v_owner, gen_random_uuid(), '2026-12-12'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', (select id from seed_party where key = 'op-velez'), null, 'SUELDO', 'Sueldo · Camilo Vélez', 2120000, '2026-12-12', '2026-12-12', daterange('2026-12-01', '2026-12-15'::date + 1), false, v_owner, '2026-12-12'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 2120000, '2026-12-12', 'efectivo', v_owner, gen_random_uuid(), '2026-12-12'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', (select id from seed_party where key = 'op-munoz'), null, 'SUELDO', 'Sueldo · Jhon Muñoz', 2600000, '2026-11-30', '2026-11-30', daterange('2026-11-16', '2026-11-30'::date + 1), false, v_owner, '2026-11-30'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 2600000, '2026-11-30', 'efectivo', v_owner, gen_random_uuid(), '2026-11-30'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', (select id from seed_party where key = 'op-ceballos'), null, 'SUELDO', 'Sueldo · Andrés Ceballos', 2450000, '2026-11-30', '2026-11-30', daterange('2026-11-16', '2026-11-30'::date + 1), false, v_owner, '2026-11-30'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 2450000, '2026-11-30', 'efectivo', v_owner, gen_random_uuid(), '2026-11-30'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', (select id from seed_party where key = 'op-ospina'), null, 'SUELDO', 'Sueldo · Wilmer Ospina', 1980000, '2026-11-30', '2026-11-30', daterange('2026-11-16', '2026-11-30'::date + 1), false, v_owner, '2026-11-30'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 1980000, '2026-11-30', 'efectivo', v_owner, gen_random_uuid(), '2026-11-30'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', (select id from seed_party where key = 'op-rios'), null, 'SUELDO', 'Sueldo · Sebastián Ríos', 1850000, '2026-11-30', '2026-11-30', daterange('2026-11-16', '2026-11-30'::date + 1), false, v_owner, '2026-11-30'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 1850000, '2026-11-30', 'efectivo', v_owner, gen_random_uuid(), '2026-11-30'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', (select id from seed_party where key = 'op-velez'), null, 'SUELDO', 'Sueldo · Camilo Vélez', 2120000, '2026-11-30', '2026-11-30', daterange('2026-11-16', '2026-11-30'::date + 1), false, v_owner, '2026-11-30'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 2120000, '2026-11-30', 'efectivo', v_owner, gen_random_uuid(), '2026-11-30'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', null, (select id from public.machines where org_id = v_org and code = 'EX-01'), 'COMBUSTIBLE', 'Combustible flota · surtido semanal', 4600000, '2026-12-11', '2026-12-11', null, true, v_owner, '2026-12-11'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 4600000, '2026-12-11', 'efectivo', v_owner, gen_random_uuid(), '2026-12-11'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', null, (select id from public.machines where org_id = v_org and code = 'EX-02'), 'REPARACION', 'Cambio de bomba hidráulica · mantenimiento preventivo 18.000 h', 4200000, '2026-12-11', '2026-12-11', null, true, v_owner, '2026-12-11'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 4200000, '2026-12-11', 'efectivo', v_owner, gen_random_uuid(), '2026-12-11'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', null, (select id from public.machines where org_id = v_org and code = 'EX-01'), 'REPUESTO', 'Cambio de filtros hidráulicos', 2450000, '2026-12-10', '2026-12-10', null, true, v_owner, '2026-12-10'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 2450000, '2026-12-10', 'efectivo', v_owner, gen_random_uuid(), '2026-12-10'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', null, (select id from public.machines where org_id = v_org and code = 'VQ-02'), 'REPARACION', 'Reparación sistema de frenos', 3100000, '2026-12-09', '2026-12-09', null, true, v_owner, '2026-12-09'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 3100000, '2026-12-09', 'efectivo', v_owner, gen_random_uuid(), '2026-12-09'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', null, null, 'OTRO', 'Papelería y viáticos de gerencia', 620000, '2026-12-08', '2026-12-08', null, false, v_owner, '2026-12-08'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 620000, '2026-12-08', 'efectivo', v_owner, gen_random_uuid(), '2026-12-08'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', null, (select id from public.machines where org_id = v_org and code = 'MN-01'), 'COMBUSTIBLE', 'Combustible motoniveladora', 1980000, '2026-12-08', '2026-12-08', null, true, v_owner, '2026-12-08'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 1980000, '2026-12-08', 'efectivo', v_owner, gen_random_uuid(), '2026-12-08'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', null, (select id from public.machines where org_id = v_org and code = 'RD-01'), 'REPUESTO', 'Llantas rodillo RD-01', 3800000, '2026-12-06', '2026-12-06', null, false, v_owner, '2026-12-06'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 3800000, '2026-12-06', 'efectivo', v_owner, gen_random_uuid(), '2026-12-06'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', null, null, 'OTRO', 'Alimentación cuadrilla obra Rionegro', 480000, '2026-12-05', '2026-12-05', null, false, v_owner, '2026-12-05'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 480000, '2026-12-05', 'efectivo', v_owner, gen_random_uuid(), '2026-12-05'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', null, null, 'COMBUSTIBLE', 'Combustible flota · mes anterior', 5100000, '2026-11-06', '2026-11-06', null, true, v_owner, '2026-11-06'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 5100000, '2026-11-06', 'efectivo', v_owner, gen_random_uuid(), '2026-11-06'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', null, (select id from public.machines where org_id = v_org and code = 'RX-01'), 'REPUESTO', 'Mangueras hidráulicas retroexcavadora', 2200000, '2026-11-14', '2026-11-14', null, true, v_owner, '2026-11-14'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 2200000, '2026-11-14', 'efectivo', v_owner, gen_random_uuid(), '2026-11-14'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', null, null, 'OTRO', 'Dotación y elementos de seguridad', 540000, '2026-11-20', '2026-11-20', null, false, v_owner, '2026-11-20'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 540000, '2026-11-20', 'efectivo', v_owner, gen_random_uuid(), '2026-11-20'::date from o;
  with o as (insert into public.obligations (org_id, direction, party_id, machine_id, category, concept, amount_cop, issued_on, due_on, payroll_period, paper_support, created_by, created_at)
    values (v_org, 'payable', null, null, 'SUELDO', 'Nómina de operarios · 1ra quincena de noviembre', 11000000, '2026-11-15', '2026-11-15', null, false, v_owner, '2026-11-15'::date) returning id)
  insert into public.settlements (org_id, obligation_id, amount_cop, occurred_on, method, recorded_by, request_id, created_at)
  select v_org, o.id, 11000000, '2026-11-15', 'efectivo', v_owner, gen_random_uuid(), '2026-11-15'::date from o;
  -- Paradas de taller (enlazadas al gasto de reparación por concepto y máquina)
  insert into public.maintenance_records (org_id, machine_id, obligation_id, reason, started_on, estimated_days, created_by)
  values (v_org, (select id from public.machines where org_id = v_org and code = 'VQ-02'), (select id from public.obligations where org_id = v_org and direction = 'payable' and concept = 'Reparación sistema de frenos' and amount_cop = 3100000 limit 1), 'Reparación sistema de frenos', '2026-12-09', 8, v_owner);
  insert into public.maintenance_records (org_id, machine_id, obligation_id, reason, started_on, estimated_days, created_by)
  values (v_org, (select id from public.machines where org_id = v_org and code = 'EX-02'), (select id from public.obligations where org_id = v_org and direction = 'payable' and concept = 'Cambio de bomba hidráulica · mantenimiento preventivo 18.000 h' and amount_cop = 4200000 limit 1), 'Cambio de bomba hidráulica · mantenimiento preventivo 18.000 h', '2026-12-11', 5, v_owner);
  -- Cotizaciones
  insert into public.quotes (org_id, machine_id, customer_name, hours, rate_cop, quoted_on, created_by)
  values (v_org, (select id from public.machines where org_id = v_org and code = 'EX-01'), 'Constructora Andina S.A.S.', 120, 120000, '2026-12-08', v_owner);
end $seed$;
