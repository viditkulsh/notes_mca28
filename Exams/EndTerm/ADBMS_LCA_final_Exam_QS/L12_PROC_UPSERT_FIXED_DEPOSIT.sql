-- L12. PROC_UPSERT_FIXED_DEPOSIT - insert new FD or add to existing FD
-- Question: Write a procedure to insert a new fixed deposit or add principal to an existing fixed deposit.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE fixed_deposits (
  fd_id NUMBER PRIMARY KEY, cust_id NUMBER, principal NUMBER, rate NUMBER,
  maturity_amt NUMBER, status VARCHAR2(10));

CREATE OR REPLACE PROCEDURE proc_upsert_fixed_deposit (
  p_fd_id NUMBER, p_cust_id NUMBER, p_principal NUMBER, p_rate NUMBER) IS
  v_old NUMBER;
BEGIN
  SELECT principal INTO v_old FROM fixed_deposits WHERE fd_id = p_fd_id;
  UPDATE fixed_deposits
  SET principal = v_old + p_principal,
      maturity_amt = (v_old + p_principal) * (1 + rate / 100)
  WHERE fd_id = p_fd_id;
  DBMS_OUTPUT.PUT_LINE('FD ' || p_fd_id || ' updated. New principal = ' || (v_old + p_principal));
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    INSERT INTO fixed_deposits VALUES
      (p_fd_id, p_cust_id, p_principal, p_rate, p_principal * (1 + p_rate / 100), 'ACTIVE');
    DBMS_OUTPUT.PUT_LINE('FD ' || p_fd_id || ' inserted.');
END;
/
EXEC proc_upsert_fixed_deposit(1, 101, 10000, 5);
EXEC proc_upsert_fixed_deposit(1, 101, 5000, 5);
SELECT * FROM fixed_deposits;

-- POSTGRESQL FORMAT
CREATE TABLE fixed_deposits (
  fd_id NUMERIC PRIMARY KEY, cust_id NUMERIC, principal NUMERIC, rate NUMERIC,
  maturity_amt NUMERIC, status VARCHAR(10));

CREATE OR REPLACE PROCEDURE proc_upsert_fixed_deposit(
  p_fd_id NUMERIC, p_cust_id NUMERIC, p_principal NUMERIC, p_rate NUMERIC)
LANGUAGE plpgsql AS $$
DECLARE
  v_old NUMERIC;
BEGIN
  SELECT principal INTO v_old FROM fixed_deposits WHERE fd_id = p_fd_id;
  IF FOUND THEN
    UPDATE fixed_deposits
    SET principal = v_old + p_principal,
        maturity_amt = (v_old + p_principal) * (1 + rate / 100)
    WHERE fd_id = p_fd_id;
    RAISE NOTICE 'FD % updated. New principal = %', p_fd_id, v_old + p_principal;
  ELSE
    INSERT INTO fixed_deposits VALUES
      (p_fd_id, p_cust_id, p_principal, p_rate, p_principal * (1 + p_rate / 100), 'ACTIVE');
    RAISE NOTICE 'FD % inserted.', p_fd_id;
  END IF;
END;
$$;
CALL proc_upsert_fixed_deposit(1, 101, 10000, 5);
CALL proc_upsert_fixed_deposit(1, 101, 5000, 5);
SELECT * FROM fixed_deposits;
