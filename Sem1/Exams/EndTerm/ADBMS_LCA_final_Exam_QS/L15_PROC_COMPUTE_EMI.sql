-- L15. PROC_COMPUTE_EMI - IN OUT and OUT parameters, EMI formula
-- Question: Write a procedure using IN, IN OUT, and OUT parameters to compute a home-loan EMI.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE home_loans (loan_id NUMBER PRIMARY KEY, principal NUMBER, tenure_months NUMBER);
INSERT INTO home_loans VALUES (1, 1000000, 120);
INSERT INTO home_loans VALUES (2, 500000, 0);

CREATE OR REPLACE PROCEDURE proc_compute_emi (
  p_loan_id IN NUMBER, p_interest_rate IN OUT NUMBER, p_monthly_emi OUT NUMBER) IS
  v_p NUMBER;
  v_n NUMBER;
  v_r NUMBER;
BEGIN
  SELECT principal, tenure_months INTO v_p, v_n FROM home_loans WHERE loan_id = p_loan_id;
  IF p_interest_rate < 7.5 THEN
    p_interest_rate := 7.5;
  END IF;
  v_r := p_interest_rate / 12 / 100;
  p_monthly_emi := ROUND(v_p * v_r * POWER(1 + v_r, v_n) / (POWER(1 + v_r, v_n) - 1), 2);
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    DBMS_OUTPUT.PUT_LINE('Loan id not found');
    p_monthly_emi := NULL;
  WHEN ZERO_DIVIDE THEN
    DBMS_OUTPUT.PUT_LINE('Tenure cannot be zero');
    p_monthly_emi := NULL;
END;
/
DECLARE
  v_rate NUMBER;
  v_emi NUMBER;
BEGIN
  v_rate := 6; proc_compute_emi(1, v_rate, v_emi);
  DBMS_OUTPUT.PUT_LINE('Rate = ' || v_rate || ' EMI = ' || v_emi);
  v_rate := 9; proc_compute_emi(99, v_rate, v_emi);
  v_rate := 9; proc_compute_emi(2, v_rate, v_emi);
END;
/

-- POSTGRESQL FORMAT
CREATE TABLE home_loans (loan_id NUMERIC PRIMARY KEY, principal NUMERIC, tenure_months NUMERIC);
INSERT INTO home_loans VALUES (1, 1000000, 120);
INSERT INTO home_loans VALUES (2, 500000, 0);

CREATE OR REPLACE PROCEDURE proc_compute_emi(
  IN p_loan_id NUMERIC, INOUT p_interest_rate NUMERIC, OUT p_monthly_emi NUMERIC)
LANGUAGE plpgsql AS $$
DECLARE
  v_p NUMERIC;
  v_n NUMERIC;
  v_r NUMERIC;
BEGIN
  SELECT principal, tenure_months INTO v_p, v_n FROM home_loans WHERE loan_id = p_loan_id;
  IF NOT FOUND THEN
    RAISE NOTICE 'Loan id not found';
    p_monthly_emi := NULL;
    RETURN;
  END IF;
  IF p_interest_rate < 7.5 THEN p_interest_rate := 7.5; END IF;
  IF v_n = 0 THEN
    RAISE NOTICE 'Tenure cannot be zero';
    p_monthly_emi := NULL;
  ELSE
    v_r := p_interest_rate / 12 / 100;
    p_monthly_emi := ROUND(v_p * v_r * POWER(1 + v_r, v_n) / (POWER(1 + v_r, v_n) - 1), 2);
  END IF;
END;
$$;
CALL proc_compute_emi(1, 6, NULL);
CALL proc_compute_emi(99, 9, NULL);
CALL proc_compute_emi(2, 9, NULL);
