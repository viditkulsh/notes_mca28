-- L11. TRG_GUEST_HIST_PROTECT - block deleting more than 4 guest stays
-- Question: Write a compound trigger that blocks deleting more than 4 guest stay records in one statement.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE guest_stays (
  stay_id NUMBER PRIMARY KEY, guest_name VARCHAR2(30), room_no NUMBER, checkout_date DATE);
INSERT INTO guest_stays VALUES (1, 'Amit', 101, SYSDATE);
INSERT INTO guest_stays VALUES (2, 'Neha', 102, SYSDATE);
INSERT INTO guest_stays VALUES (3, 'Raj', 103, SYSDATE);
INSERT INTO guest_stays VALUES (4, 'Sara', 104, SYSDATE);
INSERT INTO guest_stays VALUES (5, 'Vikas', 105, SYSDATE);
INSERT INTO guest_stays VALUES (6, 'Priya', 106, SYSDATE);

CREATE OR REPLACE TRIGGER trg_guest_hist_protect
FOR DELETE ON guest_stays
COMPOUND TRIGGER
  v_cnt NUMBER := 0;
  BEFORE EACH ROW IS
  BEGIN
    v_cnt := v_cnt + 1;
  END BEFORE EACH ROW;
  AFTER STATEMENT IS
  BEGIN
    IF v_cnt > 4 THEN
      RAISE_APPLICATION_ERROR(-20124, 'Cannot delete more than 4 guest stay records at once');
    END IF;
  END AFTER STATEMENT;
END trg_guest_hist_protect;
/
DELETE FROM guest_stays WHERE stay_id = 1; -- allowed
DELETE FROM guest_stays; -- 5 rows: ORA-20124, blocked
SELECT COUNT(*) FROM guest_stays; -- 5 rows still present

-- POSTGRESQL FORMAT
CREATE TABLE guest_stays (
  stay_id NUMERIC PRIMARY KEY, guest_name VARCHAR(30), room_no NUMERIC, checkout_date TIMESTAMP);
INSERT INTO guest_stays VALUES (1, 'Amit', 101, CURRENT_TIMESTAMP);
INSERT INTO guest_stays VALUES (2, 'Neha', 102, CURRENT_TIMESTAMP);
INSERT INTO guest_stays VALUES (3, 'Raj', 103, CURRENT_TIMESTAMP);
INSERT INTO guest_stays VALUES (4, 'Sara', 104, CURRENT_TIMESTAMP);
INSERT INTO guest_stays VALUES (5, 'Vikas', 105, CURRENT_TIMESTAMP);
INSERT INTO guest_stays VALUES (6, 'Priya', 106, CURRENT_TIMESTAMP);

CREATE OR REPLACE FUNCTION trg_guest_hist_protect_fn()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_cnt INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM deleted_rows;
  IF v_cnt > 4 THEN
    RAISE EXCEPTION 'Cannot delete more than 4 guest stay records at once';
  END IF;
  RETURN NULL;
END;
$$;
CREATE TRIGGER trg_guest_hist_protect
AFTER DELETE ON guest_stays
REFERENCING OLD TABLE AS deleted_rows
FOR EACH STATEMENT EXECUTE FUNCTION trg_guest_hist_protect_fn();
DELETE FROM guest_stays WHERE stay_id = 1; -- allowed
DELETE FROM guest_stays; -- blocked; delete is rolled back
SELECT COUNT(*) FROM guest_stays;
