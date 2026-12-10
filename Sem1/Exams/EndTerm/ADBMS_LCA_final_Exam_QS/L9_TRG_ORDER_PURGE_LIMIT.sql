-- L9. TRG_ORDER_PURGE_LIMIT - block deleting more than 3 completed orders
-- Question: Write a compound trigger that blocks deleting more than 3 completed orders in one statement.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE completed_orders (
  order_id NUMBER PRIMARY KEY, cust_id NUMBER, total_amt NUMBER, order_status VARCHAR2(15));
INSERT INTO completed_orders VALUES (1, 101, 2500, 'COMPLETED');
INSERT INTO completed_orders VALUES (2, 102, 1800, 'COMPLETED');
INSERT INTO completed_orders VALUES (3, 103, 4200, 'COMPLETED');
INSERT INTO completed_orders VALUES (4, 104, 900, 'COMPLETED');
INSERT INTO completed_orders VALUES (5, 105, 3100, 'COMPLETED');

CREATE OR REPLACE TRIGGER trg_order_purge_limit
FOR DELETE ON completed_orders
COMPOUND TRIGGER
  v_cnt NUMBER := 0;
  BEFORE EACH ROW IS
  BEGIN
    v_cnt := v_cnt + 1;
  END BEFORE EACH ROW;
  AFTER STATEMENT IS
  BEGIN
    IF v_cnt > 3 THEN
      DBMS_OUTPUT.PUT_LINE('ALERT: Trying to delete ' || v_cnt || ' completed orders at once!');
      RAISE_APPLICATION_ERROR(-20122, 'Cannot purge more than 3 completed orders in one query');
    END IF;
  END AFTER STATEMENT;
END trg_order_purge_limit;
/
DELETE FROM completed_orders WHERE order_id = 1; -- allowed
DELETE FROM completed_orders WHERE order_status = 'COMPLETED'; -- ALERT + ORA-20122 (4 rows)
SELECT COUNT(*) FROM completed_orders; -- 4 rows still present

-- POSTGRESQL FORMAT
CREATE TABLE completed_orders (
  order_id NUMERIC PRIMARY KEY, cust_id NUMERIC, total_amt NUMERIC, order_status VARCHAR(15));
INSERT INTO completed_orders VALUES (1, 101, 2500, 'COMPLETED');
INSERT INTO completed_orders VALUES (2, 102, 1800, 'COMPLETED');
INSERT INTO completed_orders VALUES (3, 103, 4200, 'COMPLETED');
INSERT INTO completed_orders VALUES (4, 104, 900, 'COMPLETED');
INSERT INTO completed_orders VALUES (5, 105, 3100, 'COMPLETED');

CREATE OR REPLACE FUNCTION trg_order_purge_limit_fn()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_cnt INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM deleted_rows;
  IF v_cnt > 3 THEN
    RAISE NOTICE 'ALERT: Trying to delete % completed orders at once!', v_cnt;
    RAISE EXCEPTION 'Cannot purge more than 3 completed orders in one query';
  END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER trg_order_purge_limit
AFTER DELETE ON completed_orders
REFERENCING OLD TABLE AS deleted_rows
FOR EACH STATEMENT EXECUTE FUNCTION trg_order_purge_limit_fn();
DELETE FROM completed_orders WHERE order_id = 1; -- allowed
DELETE FROM completed_orders WHERE order_status = 'COMPLETED'; -- rejected; statement is rolled back
SELECT COUNT(*) FROM completed_orders;
