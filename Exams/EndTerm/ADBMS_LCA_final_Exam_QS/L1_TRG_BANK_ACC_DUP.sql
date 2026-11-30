-- L1. TRG_BANK_ACC_DUP - block duplicate PAN or mobile
-- Question: Write a row-level trigger to block duplicate PAN numbers or mobile numbers.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE bank_customers (
  cust_id NUMBER PRIMARY KEY, pan_no VARCHAR2(15), mobile_no VARCHAR2(15),
  full_name VARCHAR2(50), branch_code VARCHAR2(10));

CREATE OR REPLACE TRIGGER trg_bank_acc_dup
BEFORE INSERT ON bank_customers
FOR EACH ROW
DECLARE
  v_cnt NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_cnt FROM bank_customers
  WHERE UPPER(REPLACE(pan_no, ' ', '')) = UPPER(REPLACE(:NEW.pan_no, ' ', ''))
     OR mobile_no = :NEW.mobile_no;
  IF v_cnt > 0 THEN
    RAISE_APPLICATION_ERROR(-20101, 'PAN or Mobile already registered');
  END IF;
END;
/
INSERT INTO bank_customers VALUES (1, 'ABCDE1234F', '9876543210', 'Amit', 'B01');
INSERT INTO bank_customers VALUES (2, 'abcde 1234f', '9111111111', 'Neha', 'B02');
INSERT INTO bank_customers VALUES (3, 'XYZAB9999K', '9876543210', 'Raj', 'B03');
SELECT * FROM bank_customers;

-- POSTGRESQL FORMAT
CREATE TABLE bank_customers (
  cust_id NUMERIC PRIMARY KEY, pan_no VARCHAR(15), mobile_no VARCHAR(15),
  full_name VARCHAR(50), branch_code VARCHAR(10));

CREATE OR REPLACE FUNCTION trg_bank_acc_dup_fn()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM bank_customers
    WHERE UPPER(REPLACE(pan_no, ' ', '')) = UPPER(REPLACE(NEW.pan_no, ' ', ''))
       OR mobile_no = NEW.mobile_no
  ) THEN
    RAISE EXCEPTION 'PAN or Mobile already registered';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_bank_acc_dup
BEFORE INSERT ON bank_customers
FOR EACH ROW EXECUTE FUNCTION trg_bank_acc_dup_fn();
INSERT INTO bank_customers VALUES (1, 'ABCDE1234F', '9876543210', 'Amit', 'B01');
-- Expected: the following inserts raise a duplicate PAN and duplicate mobile error.
INSERT INTO bank_customers VALUES (2, 'abcde 1234f', '9111111111', 'Neha', 'B02');
INSERT INTO bank_customers VALUES (3, 'XYZAB9999K', '9876543210', 'Raj', 'B03');
SELECT * FROM bank_customers;
