-- Q20) FLIGHT_DELAY_CBO : planner picks index for 'CANCELLED', seq scan for 'ON_TIME'

drop table if exists FLIGHT_DELAY_CBO;

create table FLIGHT_DELAY_CBO (
    flight_id    int primary key,
    delay_status varchar(10),
    delay_mins   int
);

-- 30,000 rows : first 2,700 flights cancelled -> 9% 'CANCELLED', 91% 'ON_TIME'
do $$
begin
    for i in 1..30000 loop
        insert into FLIGHT_DELAY_CBO values (
            i,
            case when i <= 2700 then 'CANCELLED' else 'ON_TIME' end,
            floor(random() * 30)
        );
    end loop;
end;
$$;

create index IDX_DELAY_STATUS on FLIGHT_DELAY_CBO(delay_status);

select delay_status, count(*) from FLIGHT_DELAY_CBO group by delay_status;

analyze FLIGHT_DELAY_CBO;

select attname, most_common_vals, most_common_freqs
from pg_stats
where tablename = 'flight_delay_cbo' and attname = 'delay_status';

-- 'CANCELLED' (9%) -> index (bitmap) scan
explain
select * from FLIGHT_DELAY_CBO where delay_status = 'CANCELLED';

-- 'ON_TIME' (91%) -> sequential (full table) scan
explain
select * from FLIGHT_DELAY_CBO where delay_status = 'ON_TIME';

-- Result:
--   pg_stats shows {ON_TIME,CANCELLED} with frequencies {0.91,0.09}, so the planner knows the skew.
--   'CANCELLED' -> Index Scan using idx_delay_status   cost = 0.29..77
--   'ON_TIME'   -> Seq Scan                            cost = 0.00..540
