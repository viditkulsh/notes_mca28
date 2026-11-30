-- L29. LOAN_DEFAULT_CBO - skewed data, histogram and plans
-- Question: Generate skewed loan-default data, gather a histogram, and compare the optimizer plans for default and non-default rows.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE loan_default_cbo (loan_id NUMBER, default_flag CHAR(1), principal_amt NUMBER);

BEGIN
  FOR i IN 1..30000 LOOP
    INSERT INTO loan_default_cbo VALUES (
      i, CASE WHEN i <= 1200 THEN 'Y' ELSE 'N' END,
      ROUND(DBMS_RANDOM.VALUE(10000, 500000)));
  END LOOP;
  COMMIT;
END;
/
CREATE INDEX idx_default_flag ON loan_default_cbo (default_flag);
EXEC DBMS_STATS.GATHER_TABLE_STATS(USER, 'LOAN_DEFAULT_CBO', METHOD_OPT => 'FOR COLUMNS default_flag SIZE 254');

SELECT table_name, num_rows, blocks, last_analyzed
FROM user_tab_statistics WHERE table_name = 'LOAN_DEFAULT_CBO';
SELECT column_name, num_distinct, histogram
FROM user_tab_col_statistics
WHERE table_name = 'LOAN_DEFAULT_CBO' AND column_name = 'DEFAULT_FLAG';

-- Compare plans
EXPLAIN PLAN FOR SELECT * FROM loan_default_cbo WHERE default_flag = 'Y';
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY); -- expected: INDEX RANGE SCAN
EXPLAIN PLAN FOR SELECT * FROM loan_default_cbo WHERE default_flag = 'N';
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY); -- expected: TABLE ACCESS FULL

-- POSTGRESQL FORMAT
CREATE TABLE loan_default_cbo (loan_id NUMERIC, default_flag CHAR(1), principal_amt NUMERIC);

INSERT INTO loan_default_cbo
SELECT i, CASE WHEN i <= 1200 THEN 'Y' ELSE 'N' END, ROUND((10000 + random() * 490000)::NUMERIC)
FROM generate_series(1, 30000) AS gs(i);
CREATE INDEX idx_default_flag ON loan_default_cbo (default_flag);
ANALYZE loan_default_cbo;

-- Inspect collected table and column statistics (most_common_vals is the histogram-like value summary).
SELECT relname, reltuples, relpages
FROM pg_class WHERE relname = 'loan_default_cbo';
SELECT attname, n_distinct, most_common_vals, most_common_freqs
FROM pg_stats WHERE tablename = 'loan_default_cbo' AND attname = 'default_flag';

-- Compare plans
EXPLAIN SELECT * FROM loan_default_cbo WHERE default_flag = 'Y';
EXPLAIN SELECT * FROM loan_default_cbo WHERE default_flag = 'N';
