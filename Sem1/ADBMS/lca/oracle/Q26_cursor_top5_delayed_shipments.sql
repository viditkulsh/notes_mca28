-- Q26) PROC_FLAG_DELAYED_SHIPMENTS : explicit cursor -> top 5 delays (> 12 hrs) into SLA_BREACH_ESCALATIONS

set serveroutput on;

-- ignore errors on first run
drop table ACTIVE_DELIVERIES;
drop table SLA_BREACH_ESCALATIONS;

create table ACTIVE_DELIVERIES (
    shipment_id number primary key,
    destination varchar2(30),
    delay_hours number
);

create table SLA_BREACH_ESCALATIONS (
    shipment_id  number,
    destination  varchar2(30),
    delay_hours  number,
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
commit;

create or replace procedure PROC_FLAG_DELAYED_SHIPMENTS as
    cursor c_ship is
        select shipment_id, destination, delay_hours
        from ACTIVE_DELIVERIES
        where delay_hours > 12
        order by delay_hours desc;

    v_ship c_ship%rowtype;
begin
    open c_ship;

    loop
        fetch c_ship into v_ship;
        exit when c_ship%notfound;            -- no more rows
        exit when c_ship%rowcount > 5;        -- only top 5

        insert into SLA_BREACH_ESCALATIONS
        values (v_ship.shipment_id, v_ship.destination, v_ship.delay_hours, sysdate);

        dbms_output.put_line('Escalated shipment ' || v_ship.shipment_id || ' to '
                             || v_ship.destination || ' (' || v_ship.delay_hours || ' hrs late)');
    end loop;

    close c_ship;
    commit;
exception
    when others then
        if c_ship%isopen then        -- close cursor even if something fails
            close c_ship;
        end if;
        raise;
end;
/

exec PROC_FLAG_DELAYED_SHIPMENTS;

select * from SLA_BREACH_ESCALATIONS;
