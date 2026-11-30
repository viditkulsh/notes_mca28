-- L30. FLIGHT_DELAY_CBO - CBO chooses index scan vs full table scan
-- Question: Generate skewed flight-delay data, gather a histogram, and compare optimizer plans for cancelled and on-time flights.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE flight_delay_cbo (flight_id NUMBER, delay_status VARCHAR2(10), delay_mins NUMBER);

BEGIN
  FOR i IN 1..30000 LOOP
    INSERT INTO flight_delay_cbo VALUES (
      i, CASE WHEN i <= 2700 THEN 'CANCELLED' ELSE 'ON_TIME' END,
      ROUND(DBMS_RANDOM.VALUE(0, 180)));
  END LOOP;
  COMMIT;
END;
/
CREATE INDEX idx_delay_status ON flight_delay_cbo (delay_status);
EXEC DBMS_STATS.GATHER_TABLE_STATS(USER, 'FLIGHT_DELAY_CBO', METHOD_OPT => 'FOR COLUMNS delay_status SIZE 254');

EXPLAIN PLAN FOR SELECT * FROM flight_delay_cbo WHERE delay_status = 'CANCELLED';
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY); -- expected: INDEX RANGE SCAN
EXPLAIN PLAN FOR SELECT * FROM flight_delay_cbo WHERE delay_status = 'ON_TIME';
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY); -- expected: TABLE ACCESS FULL

-- POSTGRESQL FORMAT
CREATE TABLE flight_delay_cbo (flight_id NUMERIC, delay_status VARCHAR(10), delay_mins NUMERIC);

INSERT INTO flight_delay_cbo
SELECT i, CASE WHEN i <= 2700 THEN 'CANCELLED' ELSE 'ON_TIME' END,
       ROUND((random() * 180)::NUMERIC)
FROM generate_series(1, 30000) AS gs(i);
CREATE INDEX idx_delay_status ON flight_delay_cbo (delay_status);
ANALYZE flight_delay_cbo;

-- Inspect collected value frequencies and compare optimizer plans.
SELECT attname, n_distinct, most_common_vals, most_common_freqs
FROM pg_stats WHERE tablename = 'flight_delay_cbo' AND attname = 'delay_status';
EXPLAIN SELECT * FROM flight_delay_cbo WHERE delay_status = 'CANCELLED';
EXPLAIN SELECT * FROM flight_delay_cbo WHERE delay_status = 'ON_TIME';
