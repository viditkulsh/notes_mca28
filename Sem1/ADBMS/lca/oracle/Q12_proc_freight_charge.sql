-- Q12) PROC_CALC_FREIGHT_CHARGE : tariff with IN OUT fuel surcharge on CARGO_ORDERS

set serveroutput on;

-- ignore error on first run
drop table CARGO_ORDERS;

create table CARGO_ORDERS (
    ship_id     number primary key,
    distance_km number,
    weight_tons number(8,2)
);

insert into CARGO_ORDERS values (1, 350, 10);
insert into CARGO_ORDERS values (2, 1200, 8);

create or replace procedure PROC_CALC_FREIGHT_CHARGE (
    p_ship_id        in     number,
    p_fuel_surcharge in out number,
    p_total_tariff   out    number
) as
    v_distance number;
    v_weight   number;
    v_base     number;
begin
    select distance_km, weight_tons into v_distance, v_weight
    from CARGO_ORDERS where ship_id = p_ship_id;

    if v_distance > 500 then
        p_fuel_surcharge := p_fuel_surcharge + 2;      -- +2% for long distance
    end if;

    v_base := v_distance * v_weight * 10;              -- Rs. 10 per ton-km
    p_total_tariff := round(v_base + (v_base * p_fuel_surcharge / 100), 2);
exception
    when no_data_found then
        dbms_output.put_line('Shipment ' || p_ship_id || ' is invalid');
        p_total_tariff := 0;
end;
/

declare
    v_fuel   number;
    v_tariff number;
begin
    v_fuel := 5;
    PROC_CALC_FREIGHT_CHARGE(1, v_fuel, v_tariff);     -- 350 km -> surcharge stays 5
    dbms_output.put_line('Ship 1 -> surcharge: ' || v_fuel || '%, tariff: ' || v_tariff);

    v_fuel := 5;
    PROC_CALC_FREIGHT_CHARGE(2, v_fuel, v_tariff);     -- 1200 km -> surcharge 7
    dbms_output.put_line('Ship 2 -> surcharge: ' || v_fuel || '%, tariff: ' || v_tariff);

    v_fuel := 5;
    PROC_CALC_FREIGHT_CHARGE(99, v_fuel, v_tariff);    -- NO_DATA_FOUND
end;
/
