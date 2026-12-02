-- Q16) CLICKSTREAM_EVENTS : EXPLAIN + I/O (buffers) before / after B-Tree index

drop table if exists CLICKSTREAM_EVENTS;

create table CLICKSTREAM_EVENTS (
    event_id     int primary key,
    user_segment varchar(20),
    event_type   varchar(20),
    session_sec  int
);

-- 50,000 rows
do $$
begin
    for i in 1..50000 loop
        insert into CLICKSTREAM_EVENTS values (
            i,
            'SEG_' || (floor(random() * 500) + 1),        -- 500 user segments
            case mod(i, 5) when 0 then 'VIEW'
                           when 1 then 'CLICK'
                           when 2 then 'SEARCH'
                           when 3 then 'ADD_TO_CART'
                           else 'PURCHASE' end,
            floor(random() * 1800) + 5
        );
    end loop;
end;
$$;

analyze CLICKSTREAM_EVENTS;

-- 1) BEFORE index : "buffers" = pages read (I/O)
explain (analyze, buffers)
select * from CLICKSTREAM_EVENTS where user_segment = 'SEG_101' and event_type = 'PURCHASE';

-- 2) B-Tree index
create index IDX_SEGMENT_EVENT on CLICKSTREAM_EVENTS(user_segment, event_type);

-- 3) AFTER index
explain (analyze, buffers)
select * from CLICKSTREAM_EVENTS where user_segment = 'SEG_101' and event_type = 'PURCHASE';

-- Result (numbers change a little on every machine):
--   Before index : Seq Scan            cost = 0.00..1088   Buffers (pages read) = 338
--   After index  : Bitmap Index Scan + Bitmap Heap Scan
--                                      cost = 4.50..70     Buffers (pages read) = 20
--   The index reads only the matching rows, so I/O drops from 338 pages to about 20.
