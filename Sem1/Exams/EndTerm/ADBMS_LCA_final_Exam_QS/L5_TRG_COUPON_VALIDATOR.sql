-- L5. TRG_COUPON_VALIDATOR - discount limit and auto net payable
-- Question: Write a row-level trigger to limit discounts to 30% and calculate net payable automatically.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE promo_orders (
  order_id NUMBER PRIMARY KEY, order_total NUMBER, coupon_code VARCHAR2(20),
  discount_amt NUMBER, net_payable NUMBER);

CREATE OR REPLACE TRIGGER trg_coupon_validator
BEFORE INSERT OR UPDATE ON promo_orders
FOR EACH ROW
BEGIN
  IF :NEW.discount_amt > 0.30 * :NEW.order_total THEN
    RAISE_APPLICATION_ERROR(-20112, 'Discount cannot be more than 30% of order total');
  END IF;
  :NEW.net_payable := :NEW.order_total - :NEW.discount_amt;
END;
/
INSERT INTO promo_orders VALUES (1, 10000, 'SAVE20', 2000, NULL);
INSERT INTO promo_orders VALUES (2, 10000, 'BIG50', 5000, NULL);
SELECT * FROM promo_orders;

-- POSTGRESQL FORMAT
CREATE TABLE promo_orders (
  order_id NUMERIC PRIMARY KEY, order_total NUMERIC, coupon_code VARCHAR(20),
  discount_amt NUMERIC, net_payable NUMERIC);

CREATE OR REPLACE FUNCTION trg_coupon_validator_fn()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.discount_amt > 0.30 * NEW.order_total THEN
    RAISE EXCEPTION 'Discount cannot be more than 30%% of order total';
  END IF;
  NEW.net_payable := NEW.order_total - NEW.discount_amt;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_coupon_validator
BEFORE INSERT OR UPDATE ON promo_orders
FOR EACH ROW EXECUTE FUNCTION trg_coupon_validator_fn();
INSERT INTO promo_orders VALUES (1, 10000, 'SAVE20', 2000, NULL);
-- Expected: the next row is rejected; order 1 has net_payable = 8000.
INSERT INTO promo_orders VALUES (2, 10000, 'BIG50', 5000, NULL);
SELECT * FROM promo_orders;
