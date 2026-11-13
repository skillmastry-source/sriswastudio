-- Additive migration for the existing Hostinger deployment.
-- Existing products keep a NULL SKU until a code is assigned in the product form.
ALTER TABLE products ADD COLUMN IF NOT EXISTS sku text;

CREATE UNIQUE INDEX IF NOT EXISTS products_sku_unique
  ON products (lower(sku))
  WHERE sku IS NOT NULL;
