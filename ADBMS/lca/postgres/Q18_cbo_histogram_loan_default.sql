-- Q18) LOAN_DEFAULT_CBO : statistics + EXPLAIN for skewed 'Y' vs 'N'

drop table if exists LOAN_DEFAULT_CBO;

create table LOAN_DEFAULT_CBO (
    loan_id       int primary key,
    default_flag  char(1),
    principal_amt numeric(12,2)
);

-- 30,000 rows : every 25th loan is a default -> 4% 'Y', 96% 'N'
do $$
begin
    for i in 1..30000 loop
        insert into LOAN_DEFAULT_CBO values (
            i,
            case when mod(i, 25) = 0 then 'Y' else 'N' end,
            round((random() * 2000000)::numeric, 2)
        );
    end loop;
end;
$$;

create index IDX_DEFAULT_FLAG on LOAN_DEFAULT_CBO(default_flag);

select default_flag, count(*) from LOAN_DEFAULT_CBO group by default_flag;

analyze LOAN_DEFAULT_CBO;          -- gather table + column statistics

-- table statistics
select relname, reltuples, relpages
from pg_class
where relname = 'loan_default_cbo';

-- column statistics (most common values + their frequency = histogram)
select attname, n_distinct, most_common_vals, most_common_freqs
from pg_stats
where tablename = 'loan_default_cbo' and attname = 'default_flag';

-- 'Y' = 4% rows -> index (bitmap) scan
explain
select * from LOAN_DEFAULT_CBO where default_flag = 'Y';

-- 'N' = 96% rows -> sequential (full table) scan
explain
select * from LOAN_DEFAULT_CBO where default_flag = 'N';

-- Result:
--   pg_stats shows {N,Y} with frequencies {0.96,0.04}, so the planner knows the skew.
--   'Y' -> Index Scan using idx_default_flag     cost = 0.29..134   (few rows -> index is cheaper)
--   'N' -> Seq Scan                              cost = 0.00..538   (most rows -> full scan is cheaper)
