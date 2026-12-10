-- Q20) FLIGHT_DELAY_CBO : CBO picks index for 'CANCELLED', full scan for 'ON_TIME'

set linesize 200;
set pagesize 100;
column table_name  format a20
column column_name format a15

-- ignore error on first run
drop table FLIGHT_DELAY_CBO;

create table FLIGHT_DELAY_CBO (
    flight_id    number primary key,
    delay_status varchar2(10),
    delay_mins   number
);

-- 30,000 rows : first 2,700 flights cancelled -> 9% 'CANCELLED', 91% 'ON_TIME'
begin
    for i in 1..30000 loop
        insert into FLIGHT_DELAY_CBO values (
            i,
            case when i <= 2700 then 'CANCELLED' else 'ON_TIME' end,
            trunc(dbms_random.value(0, 30))
        );
    end loop;
    commit;
end;
/

create index IDX_DELAY_STATUS on FLIGHT_DELAY_CBO(delay_status);

select delay_status, count(*) from FLIGHT_DELAY_CBO group by delay_status;

begin
    dbms_stats.gather_table_stats(
        ownname    => user,
        tabname    => 'FLIGHT_DELAY_CBO',
        method_opt => 'FOR ALL COLUMNS SIZE 254',   -- histogram shows the skew
        cascade    => true);
end;
/

select column_name, num_distinct, histogram
from user_tab_col_statistics
where table_name = 'FLIGHT_DELAY_CBO';

-- 'CANCELLED' (9%) -> INDEX RANGE SCAN
explain plan for
select * from FLIGHT_DELAY_CBO where delay_status = 'CANCELLED';

select * from table(dbms_xplan.display);

-- 'ON_TIME' (91%) -> TABLE ACCESS FULL
explain plan for
select * from FLIGHT_DELAY_CBO where delay_status = 'ON_TIME';

select * from table(dbms_xplan.display);

-- Result:
--   DELAY_STATUS has a FREQUENCY histogram, so the CBO knows 'CANCELLED' = 2700 rows and 'ON_TIME' = 27300 rows.
--   'CANCELLED' -> INDEX RANGE SCAN (IDX_DELAY_STATUS)   Cost = 16
--   'ON_TIME'   -> TABLE ACCESS FULL                     Cost = 25
