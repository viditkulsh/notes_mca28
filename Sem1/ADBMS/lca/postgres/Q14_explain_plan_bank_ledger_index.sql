-- Q14) BANK_LEDGER_ARCHIVE : EXPLAIN before / after a composite B-Tree index

drop table if exists BANK_LEDGER_ARCHIVE;

create table BANK_LEDGER_ARCHIVE (
    txn_id    int primary key,
    branch_id int,
    txn_type  varchar(10),
    amount    numeric(12,2)
);

-- 50,000 rows using a loop
do $$
begin
    for i in 1..50000 loop
        insert into BANK_LEDGER_ARCHIVE values (
            i,
            floor(random() * 1000) + 1,                   -- branch 1 to 1000
            case mod(i, 3) when 0 then 'DEPOSIT'
                           when 1 then 'WITHDRAW'
                           else 'TRANSFER' end,
            round((random() * 100000)::numeric, 2)
        );
    end loop;
end;
$$;

analyze BANK_LEDGER_ARCHIVE;      -- gather statistics

-- 1) BEFORE index : note the cost
explain
select * from BANK_LEDGER_ARCHIVE where branch_id = 25 and txn_type = 'DEPOSIT';

-- 2) composite B-Tree index
create index IDX_BRANCH_TXNTYPE on BANK_LEDGER_ARCHIVE(branch_id, txn_type);

-- 3) AFTER index
explain
select * from BANK_LEDGER_ARCHIVE where branch_id = 25 and txn_type = 'DEPOSIT';

-- Result (cost numbers change a little on every machine):
--   Before index : Seq Scan (full table scan)                cost = 0.00..1114
--   After index  : Bitmap Index Scan on idx_branch_txntype
--                  + Bitmap Heap Scan                         cost = 4.45..58
--   Access path changed from full table scan to index scan, total cost dropped about 19 times.
