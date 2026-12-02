-- Q16) CLICKSTREAM_EVENTS : EXPLAIN PLAN + I/O cost before / after B-Tree index

set linesize 200;
set pagesize 100;
column statement_id format a12
column operation    format a18
column options      format a24
column object_name  format a20

-- ignore error on first run
drop table CLICKSTREAM_EVENTS;

create table CLICKSTREAM_EVENTS (
    event_id     number primary key,
    user_segment varchar2(20),
    event_type   varchar2(20),
    session_sec  number
);

-- 50,000 rows
begin
    for i in 1..50000 loop
        insert into CLICKSTREAM_EVENTS values (
            i,
            'SEG_' || trunc(dbms_random.value(1, 501)),   -- 500 user segments
            case mod(i, 5) when 0 then 'VIEW'
                           when 1 then 'CLICK'
                           when 2 then 'SEARCH'
                           when 3 then 'ADD_TO_CART'
                           else 'PURCHASE' end,
            trunc(dbms_random.value(5, 1800))
        );
    end loop;
    commit;
end;
/

exec dbms_stats.gather_table_stats(user, 'CLICKSTREAM_EVENTS');

delete from plan_table;

-- 1) BEFORE index
explain plan set statement_id = 'BEFORE' for
select * from CLICKSTREAM_EVENTS where user_segment = 'SEG_101' and event_type = 'PURCHASE';

select * from table(dbms_xplan.display(null, 'BEFORE'));

-- 2) B-Tree index
create index IDX_SEGMENT_EVENT on CLICKSTREAM_EVENTS(user_segment, event_type);

-- 3) AFTER index
explain plan set statement_id = 'AFTER' for
select * from CLICKSTREAM_EVENTS where user_segment = 'SEG_101' and event_type = 'PURCHASE';

select * from table(dbms_xplan.display(null, 'AFTER'));

-- 4) compare cost and I/O cost side by side
select statement_id, operation, options, object_name, cost, io_cost, cpu_cost
from plan_table
where statement_id in ('BEFORE', 'AFTER')
order by statement_id desc, id;

-- Result (cost numbers change a little on every machine):
--   Before index : TABLE ACCESS FULL                         Cost = 68, IO_COST = 68
--   After index  : INDEX RANGE SCAN (IDX_SEGMENT_EVENT)
--                  + TABLE ACCESS BY INDEX ROWID BATCHED      Cost = 21, IO_COST = 21
--   The index reads only the matching rows, so I/O cost drops about 3 times.
