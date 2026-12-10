-- L2. TRG_VENDOR_GST_GUARD - block duplicate GSTIN or support email
-- Question: Write a row-level trigger to block duplicate GSTINs or support email addresses.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE seller_accounts (
  seller_id NUMBER PRIMARY KEY, gstin VARCHAR2(20), store_name VARCHAR2(50),
  support_email VARCHAR2(60), city VARCHAR2(30));

CREATE OR REPLACE TRIGGER trg_vendor_gst_guard
BEFORE INSERT ON seller_accounts
FOR EACH ROW
DECLARE
  v_gst NUMBER;
  v_mail NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_gst FROM seller_accounts WHERE gstin = :NEW.gstin;
  SELECT COUNT(*) INTO v_mail FROM seller_accounts
  WHERE LOWER(support_email) = LOWER(:NEW.support_email);
  IF v_gst > 0 THEN
    RAISE_APPLICATION_ERROR(-20102, 'Duplicate GSTIN: ' || :NEW.gstin);
  ELSIF v_mail > 0 THEN
    RAISE_APPLICATION_ERROR(-20102, 'Duplicate support email: ' || :NEW.support_email);
  END IF;
END;
/
INSERT INTO seller_accounts VALUES (1, '27ABCDE1234F1Z5', 'Shop A', 'sales@shopa.com', 'Pune');
INSERT INTO seller_accounts VALUES (2, '27ABCDE1234F1Z5', 'Shop B', 'b@shopb.com', 'Mumbai');
INSERT INTO seller_accounts VALUES (3, '27XYZAB9999K1Z2', 'Shop C', 'SALES@SHOPA.COM', 'Delhi');

-- POSTGRESQL FORMAT
CREATE TABLE seller_accounts (
  seller_id NUMERIC PRIMARY KEY, gstin VARCHAR(20), store_name VARCHAR(50),
  support_email VARCHAR(60), city VARCHAR(30));

CREATE OR REPLACE FUNCTION trg_vendor_gst_guard_fn()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM seller_accounts WHERE gstin = NEW.gstin) THEN
    RAISE EXCEPTION 'Duplicate GSTIN: %', NEW.gstin;
  ELSIF EXISTS (SELECT 1 FROM seller_accounts WHERE LOWER(support_email) = LOWER(NEW.support_email)) THEN
    RAISE EXCEPTION 'Duplicate support email: %', NEW.support_email;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_vendor_gst_guard
BEFORE INSERT ON seller_accounts
FOR EACH ROW EXECUTE FUNCTION trg_vendor_gst_guard_fn();
INSERT INTO seller_accounts VALUES (1, '27ABCDE1234F1Z5', 'Shop A', 'sales@shopa.com', 'Pune');
-- Expected: duplicate GSTIN and duplicate support email errors.
INSERT INTO seller_accounts VALUES (2, '27ABCDE1234F1Z5', 'Shop B', 'b@shopb.com', 'Mumbai');
INSERT INTO seller_accounts VALUES (3, '27XYZAB9999K1Z2', 'Shop C', 'SALES@SHOPA.COM', 'Delhi');
