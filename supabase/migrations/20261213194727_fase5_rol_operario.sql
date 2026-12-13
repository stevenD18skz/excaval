-- Fase 5: rol "Operario" (usa el celular en la máquina; no ve plata).
alter type public.app_role add value if not exists 'operator';
