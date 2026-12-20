-- Respaldo de las canciones de ODR antes de unificar la vista de canción (solo copia; no cambia ni borra nada).
create table if not exists malgesto_app.respaldo_odr_canciones_20261220 as
  select c.* from malgesto_app.canciones c join malgesto_app.bandas b on b.id = c.banda_id where b.nombre = 'ODR';
create table if not exists malgesto_app.respaldo_odr_secciones_20261220 as
  select s.* from malgesto_app.secciones s where s.cancion_id in (select id from malgesto_app.respaldo_odr_canciones_20261220);
create table if not exists malgesto_app.respaldo_odr_acordes_20261220 as
  select a.* from malgesto_app.acordes a where a.seccion_id in (select id from malgesto_app.respaldo_odr_secciones_20261220);
create table if not exists malgesto_app.respaldo_odr_letra_lineas_20261220 as
  select l.* from malgesto_app.letra_lineas l where l.seccion_id in (select id from malgesto_app.respaldo_odr_secciones_20261220);
create table if not exists malgesto_app.respaldo_odr_letra_acordes_20261220 as
  select la.* from malgesto_app.letra_acordes la where la.linea_id in (select id from malgesto_app.respaldo_odr_letra_lineas_20261220);
alter table malgesto_app.respaldo_odr_canciones_20261220 enable row level security;
alter table malgesto_app.respaldo_odr_secciones_20261220 enable row level security;
alter table malgesto_app.respaldo_odr_acordes_20261220 enable row level security;
alter table malgesto_app.respaldo_odr_letra_lineas_20261220 enable row level security;
alter table malgesto_app.respaldo_odr_letra_acordes_20261220 enable row level security;
