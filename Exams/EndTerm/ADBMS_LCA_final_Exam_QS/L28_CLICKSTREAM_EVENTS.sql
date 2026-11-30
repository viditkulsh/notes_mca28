-- L28. CLICKSTREAM_EVENTS - B-Tree index and cost comparison
-- Question: Create a B-tree index for clickstream events and compare query plans and costs before and after indexing.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE clickstream_events (
  event_id NUMBER, user_segment VARCHAR2(10), event_type VARCHAR2(10), session_sec NUMBER);

BEGIN
  FOR i IN 1..50000 LOOP
    INSERT INTO clickstream_events VALUES (
      i, 'SEG' || MOD(i, 50),
      CASE MOD(i, 4) WHEN 0 THEN 'CLICK' WHEN 1 THEN 'VIEW' WHEN 2 THEN 'SCROLL' ELSE 'BUY' END,
      ROUND(DBMS_RANDOM.VALUE(1, 600)));
  END LOOP;
  COMMIT;
END;
/
EXEC DBMS_STATS.GATHER_TABLE_STATS(USER, 'CLICKSTREAM_EVENTS');

-- Plan BEFORE index
EXPLAIN PLAN FOR
SELECT * FROM clickstream_events WHERE user_segment = 'SEG7' AND event_type = 'BUY';
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY); -- TABLE ACCESS FULL, note Cost

CREATE INDEX idx_click_seg_type ON clickstream_events (user_segment, event_type);

-- Plan AFTER index
EXPLAIN PLAN FOR
SELECT * FROM clickstream_events WHERE user_segment = 'SEG7' AND event_type = 'BUY';
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY); -- INDEX RANGE SCAN, lower Cost

-- POSTGRESQL FORMAT
CREATE TABLE clickstream_events (
  event_id NUMERIC, user_segment VARCHAR(10), event_type VARCHAR(10), session_sec NUMERIC);

INSERT INTO clickstream_events
SELECT i, 'SEG' || MOD(i, 50),
       CASE MOD(i, 4) WHEN 0 THEN 'CLICK' WHEN 1 THEN 'VIEW' WHEN 2 THEN 'SCROLL' ELSE 'BUY' END,
       ROUND((1 + random() * 599)::NUMERIC)
FROM generate_series(1, 50000) AS gs(i);
ANALYZE clickstream_events;

-- Plan BEFORE index
EXPLAIN SELECT * FROM clickstream_events WHERE user_segment = 'SEG7' AND event_type = 'BUY';

CREATE INDEX idx_click_seg_type ON clickstream_events (user_segment, event_type);

-- Plan AFTER index
EXPLAIN SELECT * FROM clickstream_events WHERE user_segment = 'SEG7' AND event_type = 'BUY';
