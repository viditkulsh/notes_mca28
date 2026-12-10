-- Q12) PROC_CALC_FREIGHT_CHARGE : tariff with INOUT fuel surcharge on CARGO_ORDERS

drop table if exists CARGO_ORDERS;

create table CARGO_ORDERS (
    ship_id     int primary key,
    distance_km numeric,
    weight_tons numeric(8,2)
);

insert into CARGO_ORDERS values (1, 350, 10);
insert into CARGO_ORDERS values (2, 1200, 8);

create or replace procedure PROC_CALC_FREIGHT_CHARGE(
    p_ship_id              int,
    inout p_fuel_surcharge numeric,
    out   p_total_tariff   numeric
)
language plpgsql
as $$
declare
    v_distance numeric;
    v_weight   numeric;
    v_base     numeric;
begin
    select distance_km, weight_tons into strict v_distance, v_weight
    from CARGO_ORDERS where ship_id = p_ship_id;

    if v_distance > 500 then
        p_fuel_surcharge := p_fuel_surcharge + 2;      -- +2% for long distance
    end if;

    v_base := v_distance * v_weight * 10;              -- Rs. 10 per ton-km
    p_total_tariff := round(v_base + (v_base * p_fuel_surcharge / 100), 2);
exception
    when no_data_found then
        raise notice 'Shipment % is invalid', p_ship_id;
        p_total_tariff := 0;
end;
$$;

-- pass null for the OUT parameter
call PROC_CALC_FREIGHT_CHARGE(1, 5, null);     -- 350 km -> surcharge stays 5
call PROC_CALC_FREIGHT_CHARGE(2, 5, null);     -- 1200 km -> surcharge 7
call PROC_CALC_FREIGHT_CHARGE(99, 5, null);    -- no_data_found
