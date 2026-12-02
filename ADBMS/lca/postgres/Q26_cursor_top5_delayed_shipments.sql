-- Q26) PROC_FLAG_DELAYED_SHIPMENTS : explicit cursor -> top 5 delays (> 12 hrs) into SLA_BREACH_ESCALATIONS

drop table if exists ACTIVE_DELIVERIES;
drop table if exists SLA_BREACH_ESCALATIONS;

create table ACTIVE_DELIVERIES (
    shipment_id int primary key,
    destination varchar(30),
    delay_hours int
);

create table SLA_BREACH_ESCALATIONS (
    shipment_id  int,
    destination  varchar(30),
    delay_hours  int,
    escalated_on date
);

insert into ACTIVE_DELIVERIES values (1, 'Mumbai',    30);
insert into ACTIVE_DELIVERIES values (2, 'Pune',       5);
insert into ACTIVE_DELIVERIES values (3, 'Delhi',     18);
insert into ACTIVE_DELIVERIES values (4, 'Chennai',   48);
insert into ACTIVE_DELIVERIES values (5, 'Nagpur',    13);
insert into ACTIVE_DELIVERIES values (6, 'Kolkata',   72);
insert into ACTIVE_DELIVERIES values (7, 'Goa',       12);
insert into ACTIVE_DELIVERIES values (8, 'Jaipur',    26);
insert into ACTIVE_DELIVERIES values (9, 'Bengaluru', 15);

create or replace procedure PROC_FLAG_DELAYED_SHIPMENTS()
language plpgsql
as $$
declare
    c_ship cursor for
        select shipment_id, destination, delay_hours
        from ACTIVE_DELIVERIES
        where delay_hours > 12
        order by delay_hours desc;

    v_ship  record;
    v_count int := 0;
begin
    open c_ship;

    loop
        fetch c_ship into v_ship;
        exit when not found;              -- no more rows
        exit when v_count = 5;            -- only top 5

        v_count := v_count + 1;

        insert into SLA_BREACH_ESCALATIONS
        values (v_ship.shipment_id, v_ship.destination, v_ship.delay_hours, current_date);

        raise notice 'Escalated shipment % to % (% hrs late)',
                     v_ship.shipment_id, v_ship.destination, v_ship.delay_hours;
    end loop;

    close c_ship;
end;
$$;

call PROC_FLAG_DELAYED_SHIPMENTS();

select * from SLA_BREACH_ESCALATIONS;
