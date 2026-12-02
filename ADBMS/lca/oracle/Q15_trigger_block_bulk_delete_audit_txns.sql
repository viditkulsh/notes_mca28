-- Q15) TRG_TXN_BULK_DEL : block deleting more than 2 rows of AUDIT_TRANSACTIONS

set serveroutput on;

-- ignore error on first run
drop table AUDIT_TRANSACTIONS;

create table AUDIT_TRANSACTIONS (
    txn_id   number primary key,
    acc_no   varchar2(15),
    amount   number(12,2),
    txn_date date
);

insert into AUDIT_TRANSACTIONS values (1, 'ACC1001', 5000,  date '2026-11-01');
insert into AUDIT_TRANSACTIONS values (2, 'ACC1002', 12000, date '2026-11-02');
insert into AUDIT_TRANSACTIONS values (3, 'ACC1001', 750,   date '2026-11-03');
insert into AUDIT_TRANSACTIONS values (4, 'ACC1003', 30000, date '2026-11-04');
insert into AUDIT_TRANSACTIONS values (5, 'ACC1002', 2200,  date '2026-11-05');
commit;

create or replace trigger TRG_TXN_BULK_DEL
for delete on AUDIT_TRANSACTIONS
compound trigger

    v_count number := 0;

    before each row is
    begin
        v_count := v_count + 1;          -- count every row being deleted
    end before each row;

    after statement is
    begin
        if v_count > 2 then
            raise_application_error(-20121, 'Bulk deletion of audit logs blocked');
        end if;
    end after statement;

end TRG_TXN_BULK_DEL;
/

-- allowed : 1 row
delete from AUDIT_TRANSACTIONS where txn_id = 5;

-- allowed : 2 rows
delete from AUDIT_TRANSACTIONS where acc_no = 'ACC1001';

-- blocked : 3 rows -> whole delete is rolled back
insert into AUDIT_TRANSACTIONS values (6, 'ACC1004', 900, date '2026-11-06');
delete from AUDIT_TRANSACTIONS;

select * from AUDIT_TRANSACTIONS;
