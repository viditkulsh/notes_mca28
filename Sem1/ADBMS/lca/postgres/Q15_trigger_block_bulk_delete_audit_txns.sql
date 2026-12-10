-- Q15) TRG_TXN_BULK_DEL : block deleting more than 2 rows of AUDIT_TRANSACTIONS

drop table if exists AUDIT_TRANSACTIONS;

create table AUDIT_TRANSACTIONS (
    txn_id   int primary key,
    acc_no   varchar(15),
    amount   numeric(12,2),
    txn_date date
);

insert into AUDIT_TRANSACTIONS values (1, 'ACC1001', 5000,  date '2026-11-01');
insert into AUDIT_TRANSACTIONS values (2, 'ACC1002', 12000, date '2026-11-02');
insert into AUDIT_TRANSACTIONS values (3, 'ACC1001', 750,   date '2026-11-03');
insert into AUDIT_TRANSACTIONS values (4, 'ACC1003', 30000, date '2026-11-04');
insert into AUDIT_TRANSACTIONS values (5, 'ACC1002', 2200,  date '2026-11-05');

create or replace function fn_txn_bulk_del()
returns trigger
language plpgsql
as $$
declare
    v_count int;
begin
    select count(*) into v_count from deleted_rows;    -- rows deleted by this statement

    if v_count > 2 then
        raise exception '-20121: Bulk deletion of audit logs blocked';
    end if;

    return null;
end;
$$;

-- statement-level trigger: "deleted_rows" holds all rows deleted by one DELETE
create trigger TRG_TXN_BULK_DEL
after delete on AUDIT_TRANSACTIONS
referencing old table as deleted_rows
for each statement
execute function fn_txn_bulk_del();

-- allowed : 1 row
delete from AUDIT_TRANSACTIONS where txn_id = 5;

-- allowed : 2 rows
delete from AUDIT_TRANSACTIONS where acc_no = 'ACC1001';

-- blocked : 3 rows -> whole delete is rolled back
insert into AUDIT_TRANSACTIONS values (6, 'ACC1004', 900, date '2026-11-06');
delete from AUDIT_TRANSACTIONS;

select * from AUDIT_TRANSACTIONS;
