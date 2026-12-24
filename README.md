# EXCAVAL

Sistema de Gestión Administrativa y Operativa para una empresa de maquinaria pesada. Centraliza lo que la empresa cobra, lo que debe pagar, sus soportes y el estado de la maquinaria en una interfaz de extrema simplicidad para dueños de 30 a 50 años, su secretaria y su contador.

> **Documentación de producto y diseño: [`docs/`](./docs/README.md).** Empieza por [PRODUCTO.md](./docs/PRODUCTO.md).

## Contexto del proyecto

A diferencia de un ERP complejo, Excaval está diseñado para que un dueño consulte y registre información desde la obra, en el celular, sin curva de aprendizaje. Hay tres roles (dueño, secretaria, contador) sobre una sola interfaz; ver [DECISIONES.md D-002](./docs/DECISIONES.md).

### Módulos

| Módulo | Qué resuelve |
|---|---|
| **Dashboard** | Página de inicio con resumen de dinero (ingresos, egresos, ganancia neta del mes) y visualización gráfica de balances. |
| **Libro de Cuentas Digital** | Registro de ingresos con estado ("Pagado" / "Por Cobrar") y seguimiento automático de facturas pendientes. |
| **Control de Salidas (Egresos y Sueldos)** | Gastos categorizados (repuestos, reparaciones, combustible, otros) y pagos a operarios, en modo transaccional para evitar descuadres. |
| **Semáforo de la Máquina** | Estado operativo del activo: Trabajando / Disponible / Mantenimiento, ubicación actual y cliente/proyecto asignado. |
| **Gestión Documental y CRM** | Archivo de papeles (fotos de facturas/recibos por transacción) y archivo de clientes, con buscador global. |

### Requerimientos no funcionales

- **Mobile-first**: los directivos consultan principalmente desde el campo de obra.
- **Validación de datos** en cliente y servidor, para evitar errores contables.
- **Cero curva de aprendizaje**: formularios guiados y tarjetas (cards) en vez de tablas densas.

## Stack técnico

- **Front-end**: [Next.js](https://nextjs.org) (App Router) + [Tailwind CSS](https://tailwindcss.com)
- **Back-end**: Server Components (leer) y Server Actions (escribir), que llaman funciones de Postgres
- **Base de datos**: PostgreSQL vía [Supabase](https://supabase.com)
- **Storage**: Supabase Storage (archivo de papeles/facturas)
- **Auth**: Supabase Auth (correo electrónico/contraseña)
- **Gestor de paquetes**: pnpm

### Modelo de datos

Ver [docs/DATOS.md](./docs/DATOS.md): obligaciones (me deben / debo pagar) separadas de los movimientos de plata (abonos, pagos, reversos). **Estado actual (Fase 2):** el panel lee y escribe en Supabase con la sesión de cada usuario. El esquema está en `supabase/migrations/`.

## Desarrollo local

```bash
pnpm install
pnpm dev
```

Abre [http://localhost:3000](http://localhost:3000).

Otros scripts:

```bash
pnpm build   # build de producción
pnpm start   # sirve el build de producción
pnpm lint    # eslint
pnpm test:e2e  # accesibilidad, teclado e inicio de sesión en Chrome
```

`pnpm test:e2e` compila y levanta la app sola. Necesita Google Chrome y los usuarios `TEST_*` en `.env.local` (ver [D-049](./docs/DECISIONES.md)). Para revisar lo publicado: `PLAYWRIGHT_BASE_URL=https://… pnpm test:e2e`.

## Variables de entorno

Copia `.env.example` como `.env.local` (ignorado por git) y llena:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Las dos son públicas a propósito: lo que protege los datos es RLS. La app **no** usa la clave secreta (`service_role`). `AUTH_SECRET` ya no se usa. En Vercel van las mismas dos variables (Settings → Environment Variables).

`NEXT_PUBLIC_SITE_URL` es opcional: el dominio propio, cuando lo haya. De ahí salen los metadatos, `robots.txt` y el mapa del sitio. Si cambia la marca o la foto de la portada, `node scripts/generar-marca.mjs` vuelve a dibujar la imagen para compartir y el ícono de la pestaña.

## Base de datos (Supabase)

```
supabase/
  migrations/   esquema, funciones (API) y Storage, en orden
  seed.sql      datos de ejemplo — SOLO desarrollo
  tests/        pruebas de permisos por rol (se deshacen solas)
```

- **Migraciones:** se aplican en orden (Supabase CLI `supabase db push`, o el editor SQL). Después, regenerar `src/lib/supabase/database.types.ts`.
- **Cómo se escribe:** la app nunca hace `insert`/`update` directo. Llama funciones de Postgres (`record_settlement`, `create_expense`, `pay_payroll`, `void_obligation`…) que revisan el rol, bloquean, escriben y dejan auditoría en una sola transacción. Ver [DATOS.md](./docs/DATOS.md).
- **Usuarios:** no hay registro abierto. Un socio crea el usuario en Supabase (Authentication → Users → Add user) y le da acceso desde el editor SQL:

  ```sql
  select private.add_member('correo@ejemplo.com', 'owner', 'Nombre');      -- socio
  select private.add_member('correo@ejemplo.com', 'secretary', 'Nombre');  -- secretaria
  select private.add_member('correo@ejemplo.com', 'accountant', 'Nombre'); -- contador (solo consulta)
  select private.add_member('correo@ejemplo.com', 'operator', 'Nombre');   -- operario
  select private.set_operator_machine('correo@ejemplo.com', 'EX-01');      -- máquina que maneja
  ```

  El operario entra a `/operario`: solo ve su máquina, anota horómetro, tanqueos (quedan por aprobar) y novedades. No ve plata (D-038). Para cambiarlo de máquina se vuelve a llamar `set_operator_machine`.

  En Authentication → Sign In / Providers, **desactivar "Allow new users to sign up"**.
- **Pagos que se repiten:** las cuotas se generan con 45 días de anticipación con `ensure_installments()`. Hoy la llama el panel al abrirse; en la Fase 4 la llamará un trabajo diario (D-030).
- **Avisos diarios (Fase 4):** `pg_cron` corre `private.daily_job()` a las 11:00 UTC (6:00 a.m. Colombia) y la Edge Function `supabase/functions/enviar-avisos` envía los push. En un proyecto nuevo, después de las migraciones:
  1. Desplegar la función con `verify_jwt` desactivado (ella revisa su propio secreto).
  2. En el editor SQL, crear los secretos de Vault:
     ```sql
     select vault.create_secret('https://<proyecto>.supabase.co', 'excaval_project_url');
     select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'excaval_cron_secret');
     ```
  3. Pedir a la función que cree las llaves VAPID (quedan en Vault):
     ```sql
     select net.http_post(url := (select decrypted_secret from vault.decrypted_secrets where name = 'excaval_project_url') || '/functions/v1/enviar-avisos',
       headers := jsonb_build_object('Content-Type','application/json','x-excaval-secret',(select decrypted_secret from vault.decrypted_secrets where name = 'excaval_cron_secret')),
       body := '{"action":"init"}'::jsonb);
     ```
- **Pruebas de permisos:** pegar `supabase/tests/permisos_por_rol.sql` en el editor SQL de la base de desarrollo. Debe responder "todas las pruebas pasaron" y no deja rastro.

## Despliegue

El proyecto está vinculado a Vercel y conectado al repositorio de GitHub: cada push a `main` despliega a producción, y las demás ramas generan preview deployments automáticamente.

- Producción: https://excaval.vercel.app
- Repositorio: https://github.com/stevenD18skz/excaval
