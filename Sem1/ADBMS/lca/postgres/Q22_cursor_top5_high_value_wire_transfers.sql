-- Q22) PROC_ESCALATE_HIGH_VALUE_TXNS : explicit cursor -> top 5 wires above Rs. 5,00,000

drop table if exists DAILY_WIRE_TRANSFERS;
drop table if exists RBI_COMPLIANCE_AUDIT;

create table DAILY_WIRE_TRANSFERS (
    transfer_id  int primary key,
    sender_acc   varchar(15),
    beneficiary  varchar(50),
    transfer_amt numeric(14,2)
);

create table RBI_COMPLIANCE_AUDIT (
    transfer_id  int,
    sender_acc   varchar(15),
    transfer_amt numeric(14,2),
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

create or replace procedure PROC_ESCALATE_HIGH_VALUE_TXNS()
language plpgsql
as $$
declare
    c_txn cursor for
        select transfer_id, sender_acc, transfer_amt
        from DAILY_WIRE_TRANSFERS
        where transfer_amt > 500000
        order by transfer_amt desc;

    v_txn   record;
    v_count int := 0;        -- works like %ROWCOUNT
begin
    open c_txn;

    loop
        fetch c_txn into v_txn;
        exit when not found or v_count = 5;     -- "not found" works like %NOTFOUND

        v_count := v_count + 1;

        insert into RBI_COMPLIANCE_AUDIT
        values (v_txn.transfer_id, v_txn.sender_acc, v_txn.transfer_amt, current_date);

        raise notice '%. Txn % Rs. % escalated', v_count, v_txn.transfer_id, v_txn.transfer_amt;
    end loop;

    close c_txn;             -- Postgres has no %ISOPEN, so just close it
    raise notice 'Cursor closed';
end;
$$;

call PROC_ESCALATE_HIGH_VALUE_TXNS();

select * from RBI_COMPLIANCE_AUDIT;
