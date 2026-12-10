-- L13. PROC_UPDATE_SELLER_RATING - weighted average rating
-- Question: Write a procedure to insert a seller rating or update it using a weighted average.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE seller_metrics (
  seller_id NUMBER PRIMARY KEY, store_name VARCHAR2(50), rating NUMBER, total_orders NUMBER);

CREATE OR REPLACE PROCEDURE proc_update_seller_rating (
  p_seller_id NUMBER, p_store_name VARCHAR2, p_new_score NUMBER, p_orders_cnt NUMBER) IS
  v_rating NUMBER;
  v_orders NUMBER;
BEGIN
  SELECT rating, total_orders INTO v_rating, v_orders
  FROM seller_metrics WHERE seller_id = p_seller_id;
  UPDATE seller_metrics
  SET rating = ROUND((v_rating * v_orders + p_new_score * p_orders_cnt) / (v_orders + p_orders_cnt), 2),
      total_orders = v_orders + p_orders_cnt
  WHERE seller_id = p_seller_id;
  DBMS_OUTPUT.PUT_LINE('Seller ' || p_seller_id || ' updated.');
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    INSERT INTO seller_metrics VALUES (p_seller_id, p_store_name, p_new_score, p_orders_cnt);
    DBMS_OUTPUT.PUT_LINE('Seller ' || p_seller_id || ' inserted.');
END;
/
EXEC proc_update_seller_rating(1, 'Shop A', 4, 100);
EXEC proc_update_seller_rating(1, 'Shop A', 5, 100);
SELECT * FROM seller_metrics;

-- POSTGRESQL FORMAT
CREATE TABLE seller_metrics (
  seller_id NUMERIC PRIMARY KEY, store_name VARCHAR(50), rating NUMERIC, total_orders NUMERIC);

CREATE OR REPLACE PROCEDURE proc_update_seller_rating(
  p_seller_id NUMERIC, p_store_name VARCHAR, p_new_score NUMERIC, p_orders_cnt NUMERIC)
LANGUAGE plpgsql AS $$
DECLARE
  v_rating NUMERIC;
  v_orders NUMERIC;
BEGIN
  SELECT rating, total_orders INTO v_rating, v_orders
  FROM seller_metrics WHERE seller_id = p_seller_id;
  IF FOUND THEN
    UPDATE seller_metrics
    SET rating = ROUND((v_rating * v_orders + p_new_score * p_orders_cnt) / (v_orders + p_orders_cnt), 2),
        total_orders = v_orders + p_orders_cnt
    WHERE seller_id = p_seller_id;
    RAISE NOTICE 'Seller % updated.', p_seller_id;
  ELSE
    INSERT INTO seller_metrics VALUES (p_seller_id, p_store_name, p_new_score, p_orders_cnt);
    RAISE NOTICE 'Seller % inserted.', p_seller_id;
  END IF;
END;
$$;
CALL proc_update_seller_rating(1, 'Shop A', 4, 100);
CALL proc_update_seller_rating(1, 'Shop A', 5, 100);
SELECT * FROM seller_metrics;
