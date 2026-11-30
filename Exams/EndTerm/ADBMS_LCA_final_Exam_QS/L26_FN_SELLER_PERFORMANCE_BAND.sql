-- L26. FN_SELLER_PERFORMANCE_BAND - Platinum, Gold or Probation
-- Question: Write a function that classifies a seller as Platinum Partner, Gold Partner, or Probation.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE vendor_scorecard (seller_id NUMBER PRIMARY KEY, fulfillment_rate NUMBER, return_rate NUMBER);
INSERT INTO vendor_scorecard VALUES (1, 99, 1);
INSERT INTO vendor_scorecard VALUES (2, 95, 5);
INSERT INTO vendor_scorecard VALUES (3, 80, 10);

CREATE OR REPLACE FUNCTION fn_seller_performance_band (p_seller_id IN NUMBER)
RETURN VARCHAR2 IS
  v_f NUMBER;
  v_r NUMBER;
BEGIN
  SELECT fulfillment_rate, return_rate INTO v_f, v_r
  FROM vendor_scorecard WHERE seller_id = p_seller_id;
  IF v_f >= 98 AND v_r < 2 THEN
    RETURN 'PLATINUM PARTNER';
  ELSIF v_f >= 92 THEN
    RETURN 'GOLD PARTNER';
  ELSE
    RETURN 'PROBATION';
  END IF;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    RETURN 'SELLER NOT FOUND';
END;
/
SELECT seller_id, fn_seller_performance_band(seller_id) AS band FROM vendor_scorecard;

-- POSTGRESQL FORMAT
CREATE TABLE vendor_scorecard (seller_id NUMERIC PRIMARY KEY, fulfillment_rate NUMERIC, return_rate NUMERIC);
INSERT INTO vendor_scorecard VALUES (1, 99, 1);
INSERT INTO vendor_scorecard VALUES (2, 95, 5);
INSERT INTO vendor_scorecard VALUES (3, 80, 10);

CREATE OR REPLACE FUNCTION fn_seller_performance_band(p_seller_id NUMERIC)
RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE
  v_f NUMERIC;
  v_r NUMERIC;
BEGIN
  SELECT fulfillment_rate, return_rate INTO STRICT v_f, v_r
  FROM vendor_scorecard WHERE seller_id = p_seller_id;
  IF v_f >= 98 AND v_r < 2 THEN
    RETURN 'PLATINUM PARTNER';
  ELSIF v_f >= 92 THEN
    RETURN 'GOLD PARTNER';
  ELSE
    RETURN 'PROBATION';
  END IF;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    RETURN 'SELLER NOT FOUND';
END;
$$;
SELECT seller_id, fn_seller_performance_band(seller_id) AS band FROM vendor_scorecard;
