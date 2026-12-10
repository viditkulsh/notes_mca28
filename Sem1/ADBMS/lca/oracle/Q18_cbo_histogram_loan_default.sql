-- Q18) LOAN_DEFAULT_CBO : histogram stats + EXPLAIN PLAN for skewed 'Y' vs 'N'

set linesize 200;
set pagesize 100;
column table_name  format a20
column column_name format a15

-- ignore error on first run
drop table LOAN_DEFAULT_CBO;

create table LOAN_DEFAULT_CBO (
    loan_id       number primary key,
    default_flag  char(1),
    principal_amt number(12,2)
);

-- 30,000 rows : every 25th loan is a default -> 4% 'Y', 96% 'N'
begin
    for i in 1..30000 loop
        insert into LOAN_DEFAULT_CBO values (
            i,
            case when mod(i, 25) = 0 then 'Y' else 'N' end,
            round(dbms_random.value(50000, 2000000), 2)
        );
    end loop;
    commit;
end;
/

create index IDX_DEFAULT_FLAG on LOAN_DEFAULT_CBO(default_flag);

select default_flag, count(*) from LOAN_DEFAULT_CBO group by default_flag;

-- table + column histogram statistics
begin
    dbms_stats.gather_table_stats(
        ownname    => user,
        tabname    => 'LOAN_DEFAULT_CBO',
        method_opt => 'FOR ALL COLUMNS SIZE 254',   -- build histograms
        cascade    => true);                        -- index stats too
end;
/

select table_name, num_rows, blocks, avg_row_len, last_analyzed
from user_tab_statistics
where table_name = 'LOAN_DEFAULT_CBO';

select column_name, num_distinct, num_buckets, histogram
from user_tab_col_statistics
where table_name = 'LOAN_DEFAULT_CBO';

-- 'Y' = 4% rows -> CBO uses the index
explain plan for
select * from LOAN_DEFAULT_CBO where default_flag = 'Y';

select * from table(dbms_xplan.display);

-- 'N' = 96% rows -> CBO uses full table scan
explain plan for
select * from LOAN_DEFAULT_CBO where default_flag = 'N';

select * from table(dbms_xplan.display);

-- Result:
--   DEFAULT_FLAG has a FREQUENCY histogram, so the CBO knows 'Y' = 1200 rows and 'N' = 28800 rows.
--   'Y' -> INDEX RANGE SCAN (IDX_DEFAULT_FLAG)    Cost = 10   (few rows -> index is cheaper)
--   'N' -> TABLE ACCESS FULL                      Cost = 23   (most rows -> full scan is cheaper)
