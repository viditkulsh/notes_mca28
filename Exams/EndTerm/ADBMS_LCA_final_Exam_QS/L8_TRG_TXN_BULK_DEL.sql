-- L8. TRG_TXN_BULK_DEL - block deleting more than 2 audit records
-- Question: Write a compound trigger that blocks deleting more than 2 audit transaction records in one statement.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE audit_transactions (
  txn_id NUMBER PRIMARY KEY, acc_no NUMBER, amount NUMBER, txn_date DATE);
INSERT INTO audit_transactions VALUES (1, 1001, 5000, SYSDATE);
INSERT INTO audit_transactions VALUES (2, 1002, 7000, SYSDATE);
INSERT INTO audit_transactions VALUES (3, 1003, 9000, SYSDATE);
INSERT INTO audit_transactions VALUES (4, 1004, 3000, SYSDATE);

CREATE OR REPLACE TRIGGER trg_txn_bulk_del
FOR DELETE ON audit_transactions
COMPOUND TRIGGER
  v_cnt NUMBER := 0;
  BEFORE EACH ROW IS
  BEGIN
    v_cnt := v_cnt + 1;
  END BEFORE EACH ROW;
  AFTER STATEMENT IS
  BEGIN
    IF v_cnt > 2 THEN
      RAISE_APPLICATION_ERROR(-20121, 'Bulk deletion of audit logs blocked');
    END IF;
  END AFTER STATEMENT;
END trg_txn_bulk_del;
/
DELETE FROM audit_transactions WHERE txn_id = 1; -- 1 row deleted (allowed)
DELETE FROM audit_transactions WHERE txn_id > 1; -- ORA-20121 (3 rows), whole delete cancelled
SELECT COUNT(*) FROM audit_transactions; -- 3 rows still present

-- POSTGRESQL FORMAT
CREATE TABLE audit_transactions (
  txn_id NUMERIC PRIMARY KEY, acc_no NUMERIC, amount NUMERIC, txn_date TIMESTAMP);
INSERT INTO audit_transactions VALUES (1, 1001, 5000, CURRENT_TIMESTAMP);
INSERT INTO audit_transactions VALUES (2, 1002, 7000, CURRENT_TIMESTAMP);
INSERT INTO audit_transactions VALUES (3, 1003, 9000, CURRENT_TIMESTAMP);
INSERT INTO audit_transactions VALUES (4, 1004, 3000, CURRENT_TIMESTAMP);

CREATE OR REPLACE FUNCTION trg_txn_bulk_del_fn()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_cnt INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM deleted_rows;
  IF v_cnt > 2 THEN
    RAISE EXCEPTION 'Bulk deletion of audit logs blocked';
  END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER trg_txn_bulk_del
AFTER DELETE ON audit_transactions
REFERENCING OLD TABLE AS deleted_rows
FOR EACH STATEMENT EXECUTE FUNCTION trg_txn_bulk_del_fn();
DELETE FROM audit_transactions WHERE txn_id = 1; -- allowed
DELETE FROM audit_transactions WHERE txn_id > 1; -- rejected; statement is rolled back
SELECT COUNT(*) FROM audit_transactions;
