-- Q14) BANK_LEDGER_ARCHIVE : EXPLAIN PLAN before / after a composite B-Tree index

set linesize 200;
set pagesize 100;

-- ignore error on first run
drop table BANK_LEDGER_ARCHIVE;

create table BANK_LEDGER_ARCHIVE (
    txn_id    number primary key,
    branch_id number,
    txn_type  varchar2(10),
    amount    number(12,2)
);

-- 50,000 rows using a PL/SQL loop
begin
    for i in 1..50000 loop
        insert into BANK_LEDGER_ARCHIVE values (
            i,
            trunc(dbms_random.value(1, 1001)),            -- branch 1 to 1000
            case mod(i, 3) when 0 then 'DEPOSIT'
                           when 1 then 'WITHDRAW'
                           else 'TRANSFER' end,
            round(dbms_random.value(100, 100000), 2)
        );
    end loop;
    commit;
end;
/

exec dbms_stats.gather_table_stats(user, 'BANK_LEDGER_ARCHIVE');

-- 1) BEFORE index : note the Cost column
explain plan for
select * from BANK_LEDGER_ARCHIVE where branch_id = 25 and txn_type = 'DEPOSIT';

select * from table(dbms_xplan.display);

-- 2) composite B-Tree index
create index IDX_BRANCH_TXNTYPE on BANK_LEDGER_ARCHIVE(branch_id, txn_type);

-- 3) AFTER index
explain plan for
select * from BANK_LEDGER_ARCHIVE where branch_id = 25 and txn_type = 'DEPOSIT';

select * from table(dbms_xplan.display);

-- Result (cost numbers change a little on every machine):
--   Before index : TABLE ACCESS FULL                         Cost = 68
--   After index  : INDEX RANGE SCAN (IDX_BRANCH_TXNTYPE)
--                  + TABLE ACCESS BY INDEX ROWID BATCHED      Cost = 17
--   Access path changed from full table scan to index range scan, cost dropped about 4 times.
