-- Ejecuta en el SQL Editor de ChocoBD. Las columnas deben devolver true.
select
  has_schema_privilege('service_role', 'public', 'USAGE') as servicio_usa_esquema,
  coalesce(
    has_table_privilege('service_role', to_regclass('public.chocoweb_state')::oid, 'SELECT')
    and has_table_privilege('service_role', to_regclass('public.chocoweb_state')::oid, 'INSERT')
    and has_table_privilege('service_role', to_regclass('public.chocoweb_state')::oid, 'UPDATE'),
    false
  ) as servicio_puede_guardar_estado,
  coalesce(
    has_function_privilege('service_role', to_regprocedure('public.chocoweb_login_hit(text,boolean)')::oid, 'EXECUTE'),
    false
  ) as servicio_puede_comprobar_acceso,
  coalesce(
    has_function_privilege('service_role', to_regprocedure('public.chocoweb_heartbeat(uuid,text)')::oid, 'EXECUTE'),
    false
  ) as servicio_puede_registrar_presencia,
  coalesce(
    not has_table_privilege('anon', to_regclass('public.chocoweb_state')::oid, 'SELECT'),
    false
  ) as estado_privado;
