-- L25. FN_COMPARE_ACCOUNT_YIELD - which account earns more interest
-- Question: Write a function to compare the yearly interest earned by two savings accounts.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE savings_portfolio (acc_id NUMBER PRIMARY KEY, balance NUMBER, interest_rate NUMBER);
INSERT INTO savings_portfolio VALUES (1, 100000, 6);
INSERT INTO savings_portfolio VALUES (2, 80000, 7);
INSERT INTO savings_portfolio VALUES (3, 50000, 6);
INSERT INTO savings_portfolio VALUES (4, 60000, 5);

CREATE OR REPLACE FUNCTION fn_compare_account_yield (p_acc1 IN NUMBER, p_acc2 IN NUMBER)
RETURN VARCHAR2 IS
  v_i1 NUMBER;
  v_i2 NUMBER;
BEGIN
  SELECT balance * interest_rate / 100 INTO v_i1 FROM savings_portfolio WHERE acc_id = p_acc1;
  SELECT balance * interest_rate / 100 INTO v_i2 FROM savings_portfolio WHERE acc_id = p_acc2;
  IF v_i1 > v_i2 THEN
    RETURN 'Account ' || p_acc1 || ' earns more. Difference = ' || (v_i1 - v_i2);
  ELSIF v_i2 > v_i1 THEN
    RETURN 'Account ' || p_acc2 || ' earns more. Difference = ' || (v_i2 - v_i1);
  ELSE
    RETURN 'Both accounts earn the same interest';
  END IF;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    RETURN 'One or both account ids not found';
END;
/
SELECT fn_compare_account_yield(1, 2) FROM dual;
SELECT fn_compare_account_yield(3, 4) FROM dual;
SELECT fn_compare_account_yield(1, 99) FROM dual;

-- POSTGRESQL FORMAT
CREATE TABLE savings_portfolio (acc_id NUMERIC PRIMARY KEY, balance NUMERIC, interest_rate NUMERIC);
INSERT INTO savings_portfolio VALUES (1, 100000, 6);
INSERT INTO savings_portfolio VALUES (2, 80000, 7);
INSERT INTO savings_portfolio VALUES (3, 50000, 6);
INSERT INTO savings_portfolio VALUES (4, 60000, 5);

CREATE OR REPLACE FUNCTION fn_compare_account_yield(p_acc1 NUMERIC, p_acc2 NUMERIC)
RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE
  v_i1 NUMERIC;
  v_i2 NUMERIC;
BEGIN
  SELECT balance * interest_rate / 100 INTO STRICT v_i1
  FROM savings_portfolio WHERE acc_id = p_acc1;
  SELECT balance * interest_rate / 100 INTO STRICT v_i2
  FROM savings_portfolio WHERE acc_id = p_acc2;
  IF v_i1 > v_i2 THEN
    RETURN 'Account ' || p_acc1 || ' earns more. Difference = ' || (v_i1 - v_i2);
  ELSIF v_i2 > v_i1 THEN
    RETURN 'Account ' || p_acc2 || ' earns more. Difference = ' || (v_i2 - v_i1);
  ELSE
    RETURN 'Both accounts earn the same interest';
  END IF;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    RETURN 'One or both account ids not found';
END;
$$;
SELECT fn_compare_account_yield(1, 2);
SELECT fn_compare_account_yield(3, 4);
SELECT fn_compare_account_yield(1, 99);
