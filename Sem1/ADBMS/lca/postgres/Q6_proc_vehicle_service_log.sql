-- Q6) PROC_LOG_VEHICLE_SERVICE : add maintenance profile or update km / expense

drop table if exists FLEET_MAINTENANCE;

create table FLEET_MAINTENANCE (
    veh_id             int primary key,
    reg_no             varchar(20),
    total_km           numeric,
    cumulative_expense numeric(12,2),
    service_due        varchar(3)
);

create or replace procedure PROC_LOG_VEHICLE_SERVICE(
    p_veh_id   int,
    p_reg_no   varchar,
    p_km_added numeric,
    p_cost     numeric
)
language plpgsql
as $$
declare
    v_km  numeric;
    v_due varchar(3);
begin
    if not exists (select 1 from FLEET_MAINTENANCE where veh_id = p_veh_id) then
        insert into FLEET_MAINTENANCE
        values (p_veh_id, p_reg_no, p_km_added, p_cost,
                case when p_km_added > 10000 then 'YES' else 'NO' end);

        raise notice 'New profile created for vehicle %', p_veh_id;
    else
        update FLEET_MAINTENANCE
        set total_km           = total_km + p_km_added,
            cumulative_expense = cumulative_expense + p_cost,
            service_due        = case when total_km + p_km_added > 10000 then 'YES' else 'NO' end
        where veh_id = p_veh_id
        returning total_km, service_due into v_km, v_due;

        raise notice 'Vehicle % -> total km: %, service due: %', p_veh_id, v_km, v_due;
    end if;
end;
$$;

call PROC_LOG_VEHICLE_SERVICE(1, 'MH12AB1234', 4000, 2500);   -- insert
call PROC_LOG_VEHICLE_SERVICE(2, 'MH14CD5678', 7000, 3000);   -- insert
call PROC_LOG_VEHICLE_SERVICE(1, 'MH12AB1234', 3500, 1800);   -- update -> 7500 km, NO
call PROC_LOG_VEHICLE_SERVICE(1, 'MH12AB1234', 3000, 2200);   -- update -> 10500 km, YES

select * from FLEET_MAINTENANCE;
