-- Q22) PROC_ESCALATE_HIGH_VALUE_TXNS : explicit cursor -> top 5 wires above Rs. 5,00,000

set serveroutput on;

-- ignore errors on first run
drop table DAILY_WIRE_TRANSFERS;
drop table RBI_COMPLIANCE_AUDIT;

create table DAILY_WIRE_TRANSFERS (
    transfer_id  number primary key,
    sender_acc   varchar2(15),
    beneficiary  varchar2(50),
    transfer_amt number(14,2)
);

create table RBI_COMPLIANCE_AUDIT (
    transfer_id  number,
    sender_acc   varchar2(15),
    transfer_amt number(14,2),
    flagged_on   date
);

insert into DAILY_WIRE_TRANSFERS values (1, 'ACC1001', 'Tata Steel',     1250000);
insert into DAILY_WIRE_TRANSFERS values (2, 'ACC1002', 'Ravi Traders',    450000);
insert into DAILY_WIRE_TRANSFERS values (3, 'ACC1003', 'Infosys Ltd',     980000);
insert into DAILY_WIRE_TRANSFERS values (4, 'ACC1004', 'Sharma and Sons',  75000);
insert into DAILY_WIRE_TRANSFERS values (5, 'ACC1005', 'Reliance Retail', 2100000);
insert into DAILY_WIRE_TRANSFERS values (6, 'ACC1006', 'Patil Exports',   600000);
insert into DAILY_WIRE_TRANSFERS values (7, 'ACC1007', 'Joshi Motors',    520000);
insert into DAILY_WIRE_TRANSFERS values (8, 'ACC1008', 'Adani Ports',    3000000);
insert into DAILY_WIRE_TRANSFERS values (9, 'ACC1009', 'Mehta Jewels',    499999);
commit;

create or replace procedure PROC_ESCALATE_HIGH_VALUE_TXNS as
    cursor c_txn is
        select transfer_id, sender_acc, transfer_amt
        from DAILY_WIRE_TRANSFERS
        where transfer_amt > 500000
        order by transfer_amt desc;

    v_txn c_txn%rowtype;
begin
    open c_txn;

    loop
        fetch c_txn into v_txn;
        exit when c_txn%notfound or c_txn%rowcount > 5;     -- stop after top 5

        insert into RBI_COMPLIANCE_AUDIT
        values (v_txn.transfer_id, v_txn.sender_acc, v_txn.transfer_amt, sysdate);

        dbms_output.put_line(c_txn%rowcount || '. Txn ' || v_txn.transfer_id
                             || ' Rs. ' || v_txn.transfer_amt || ' escalated');
    end loop;

    if c_txn%isopen then
        close c_txn;
        dbms_output.put_line('Cursor closed');
    end if;

    commit;
end;
/

exec PROC_ESCALATE_HIGH_VALUE_TXNS;

select * from RBI_COMPLIANCE_AUDIT;
