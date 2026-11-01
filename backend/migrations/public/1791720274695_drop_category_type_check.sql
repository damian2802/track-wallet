-- up migration
-- Allowed category_type values are enforced in the controller (CATEGORY_TYPES in shared-types).
ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_category_type_check;


-- down migration
ALTER TABLE categories ADD CONSTRAINT categories_category_type_check CHECK (category_type IN ('INCOME', 'EXPENSE'));
