-- L4. TRG_LOAN_ELIGIBILITY - lending policy check on insert or update
-- Question: Write a row-level trigger to enforce loan eligibility rules on inserts and updates.
-- Run only the section for your database.

-- ORACLE FREESQL FORMAT
CREATE TABLE loan_applications (
  app_id NUMBER PRIMARY KEY, applicant_name VARCHAR2(50), credit_score NUMBER,
  loan_amt NUMBER, tenure_yrs NUMBER);

CREATE OR REPLACE TRIGGER trg_loan_eligibility
BEFORE INSERT OR UPDATE ON loan_applications
FOR EACH ROW
BEGIN
  IF :NEW.credit_score < 650 AND :NEW.loan_amt > 200000 THEN
    RAISE_APPLICATION_ERROR(-20111, 'Credit score below 650: loan above 2,00,000 not allowed');
  ELSIF :NEW.tenure_yrs NOT BETWEEN 1 AND 20 THEN
    RAISE_APPLICATION_ERROR(-20111, 'Tenure must be between 1 and 20 years');
  END IF;
END;
/
INSERT INTO loan_applications VALUES (1, 'Amit', 720, 500000, 10);
INSERT INTO loan_applications VALUES (2, 'Neha', 600, 300000, 5);
INSERT INTO loan_applications VALUES (3, 'Raj', 700, 100000, 25);
UPDATE loan_applications SET tenure_yrs = 0 WHERE app_id = 1;

-- POSTGRESQL FORMAT
CREATE TABLE loan_applications (
  app_id NUMERIC PRIMARY KEY, applicant_name VARCHAR(50), credit_score NUMERIC,
  loan_amt NUMERIC, tenure_yrs NUMERIC);

CREATE OR REPLACE FUNCTION trg_loan_eligibility_fn()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.credit_score < 650 AND NEW.loan_amt > 200000 THEN
    RAISE EXCEPTION 'Credit score below 650: loan above 2,00,000 not allowed';
  ELSIF NEW.tenure_yrs NOT BETWEEN 1 AND 20 THEN
    RAISE EXCEPTION 'Tenure must be between 1 and 20 years';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_loan_eligibility
BEFORE INSERT OR UPDATE ON loan_applications
FOR EACH ROW EXECUTE FUNCTION trg_loan_eligibility_fn();
INSERT INTO loan_applications VALUES (1, 'Amit', 720, 500000, 10);
-- The following statements each raise the corresponding validation error.
INSERT INTO loan_applications VALUES (2, 'Neha', 600, 300000, 5);
INSERT INTO loan_applications VALUES (3, 'Raj', 700, 100000, 25);
UPDATE loan_applications SET tenure_yrs = 0 WHERE app_id = 1;
