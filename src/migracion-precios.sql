alter table promos add column prices jsonb not null default '{}';
alter table promos alter column discount drop not null;
alter table promos drop constraint if exists promos_discount_check;
update promos set prices=(select coalesce(jsonb_object_agg(p.id::text,round(p.price*(1-promos.discount/100))),'{}'::jsonb) from products p where p.id=any(promos.product_ids)) where discount is not null;
