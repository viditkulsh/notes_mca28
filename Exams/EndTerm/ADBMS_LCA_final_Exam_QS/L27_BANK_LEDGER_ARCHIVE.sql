-- L27. BANK_LEDGER_ARCHIVE - composite index and EXPLAIN PLAN
-- Question: Create a composite index on the bank ledger and compare query plans before and after the index.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE bank_ledger_archive (
  txn_id NUMBER, branch_id NUMBER, txn_type VARCHAR2(10), amount NUMBER);

BEGIN
  FOR i IN 1..50000 LOOP
    INSERT INTO bank_ledger_archive VALUES (
      i, MOD(i, 100) + 1,
      CASE MOD(i, 3) WHEN 0 THEN 'DEPOSIT' WHEN 1 THEN 'WITHDRAW' ELSE 'TRANSFER' END,
      ROUND(DBMS_RANDOM.VALUE(100, 100000)));
  END LOOP;
  COMMIT;
END;
/
EXEC DBMS_STATS.GATHER_TABLE_STATS(USER, 'BANK_LEDGER_ARCHIVE');

-- Plan BEFORE index
EXPLAIN PLAN FOR
SELECT * FROM bank_ledger_archive WHERE branch_id = 10 AND txn_type = 'DEPOSIT';
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY); -- TABLE ACCESS FULL, note Cost

CREATE INDEX idx_ledger_branch_type ON bank_ledger_archive (branch_id, txn_type);

-- Plan AFTER index
EXPLAIN PLAN FOR
SELECT * FROM bank_ledger_archive WHERE branch_id = 10 AND txn_type = 'DEPOSIT';
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY); -- INDEX RANGE SCAN, lower Cost

-- POSTGRESQL FORMAT
CREATE TABLE bank_ledger_archive (
  txn_id NUMERIC, branch_id NUMERIC, txn_type VARCHAR(10), amount NUMERIC);

INSERT INTO bank_ledger_archive
SELECT i, MOD(i, 100) + 1,
       CASE MOD(i, 3) WHEN 0 THEN 'DEPOSIT' WHEN 1 THEN 'WITHDRAW' ELSE 'TRANSFER' END,
       ROUND((100 + random() * 99900)::NUMERIC)
FROM generate_series(1, 50000) AS gs(i);
ANALYZE bank_ledger_archive;

-- Plan BEFORE index
EXPLAIN SELECT * FROM bank_ledger_archive WHERE branch_id = 10 AND txn_type = 'DEPOSIT';

CREATE INDEX idx_ledger_branch_type ON bank_ledger_archive (branch_id, txn_type);

-- Plan AFTER index
EXPLAIN SELECT * FROM bank_ledger_archive WHERE branch_id = 10 AND txn_type = 'DEPOSIT';
