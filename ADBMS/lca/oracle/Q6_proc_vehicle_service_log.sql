-- Q6) PROC_LOG_VEHICLE_SERVICE : add maintenance profile or update km / expense

set serveroutput on;

-- ignore error on first run
drop table FLEET_MAINTENANCE;

create table FLEET_MAINTENANCE (
    veh_id             number primary key,
    reg_no             varchar2(20),
    total_km           number,
    cumulative_expense number(12,2),
    service_due        varchar2(3)
);

create or replace procedure PROC_LOG_VEHICLE_SERVICE (
    p_veh_id   number,
    p_reg_no   varchar2,
    p_km_added number,
    p_cost     number
) as
    v_count number;
    v_km    number;
    v_due   varchar2(3);
begin
    select count(*) into v_count from FLEET_MAINTENANCE where veh_id = p_veh_id;

    if v_count = 0 then
        insert into FLEET_MAINTENANCE
        values (p_veh_id, p_reg_no, p_km_added, p_cost,
                case when p_km_added > 10000 then 'YES' else 'NO' end);

        dbms_output.put_line('New profile created for vehicle ' || p_veh_id);
    else
        update FLEET_MAINTENANCE
        set total_km           = total_km + p_km_added,
            cumulative_expense = cumulative_expense + p_cost,
            service_due        = case when total_km + p_km_added > 10000 then 'YES' else 'NO' end
        where veh_id = p_veh_id
        returning total_km, service_due into v_km, v_due;

        dbms_output.put_line('Vehicle ' || p_veh_id || ' -> total km: ' || v_km || ', service due: ' || v_due);
    end if;
end;
/

-- insert
exec PROC_LOG_VEHICLE_SERVICE(1, 'MH12AB1234', 4000, 2500);
-- insert
exec PROC_LOG_VEHICLE_SERVICE(2, 'MH14CD5678', 7000, 3000);
-- update -> 7500 km, NO
exec PROC_LOG_VEHICLE_SERVICE(1, 'MH12AB1234', 3500, 1800);
-- update -> 10500 km, YES
exec PROC_LOG_VEHICLE_SERVICE(1, 'MH12AB1234', 3000, 2200);

select * from FLEET_MAINTENANCE;
