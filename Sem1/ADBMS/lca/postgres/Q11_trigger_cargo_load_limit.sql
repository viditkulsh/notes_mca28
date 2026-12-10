-- Q11) TRG_CARGO_LOAD_LIMIT : vehicle load / hazardous rules on SHIPMENT_MANIFESTS

drop table if exists SHIPMENT_MANIFESTS;

-- hazardous_flag : 'N' = normal, 'Y' = hazardous (no approval), 'A' = hazardous with approval
create table SHIPMENT_MANIFESTS (
    manifest_id     int primary key,
    vehicle_type    varchar(20),
    cargo_weight_kg numeric,
    hazardous_flag  char(1)
);

create or replace function fn_cargo_load_limit()
returns trigger
language plpgsql
as $$
begin
    if new.vehicle_type = 'MINI_VAN' and new.cargo_weight_kg > 1200 then
        raise exception '-20113: MINI_VAN cannot carry more than 1200 kg';
    end if;

    if new.vehicle_type = 'HEAVY_TRUCK' and new.cargo_weight_kg > 18000 then
        raise exception '-20113: HEAVY_TRUCK cannot carry more than 18000 kg';
    end if;

    if new.vehicle_type = 'HEAVY_TRUCK' and new.hazardous_flag = 'Y' then
        raise exception '-20113: HEAVY_TRUCK cannot carry hazardous cargo without approval';
    end if;

    return new;
end;
$$;

create trigger TRG_CARGO_LOAD_LIMIT
before insert or update on SHIPMENT_MANIFESTS
for each row
execute function fn_cargo_load_limit();

-- valid
insert into SHIPMENT_MANIFESTS values (1, 'MINI_VAN', 1000, 'N');
insert into SHIPMENT_MANIFESTS values (2, 'HEAVY_TRUCK', 15000, 'A');   -- hazardous but approved

-- invalid
insert into SHIPMENT_MANIFESTS values (3, 'MINI_VAN', 1500, 'N');       -- overweight van
insert into SHIPMENT_MANIFESTS values (4, 'HEAVY_TRUCK', 20000, 'N');   -- overweight truck
insert into SHIPMENT_MANIFESTS values (5, 'HEAVY_TRUCK', 10000, 'Y');   -- hazardous, no approval

-- invalid update
update SHIPMENT_MANIFESTS set cargo_weight_kg = 1300 where manifest_id = 1;

select * from SHIPMENT_MANIFESTS;
