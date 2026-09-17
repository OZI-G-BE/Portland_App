export type InventoryImportRow = {
  code?: unknown;
  manufacturer?: unknown;
  category?: unknown;
  price?: unknown;
  current_stock?: unknown;
  new_stock?: unknown;
  total?: unknown;
};

export function validateInventoryImportRow(row: InventoryImportRow, rowNumber: number) {
  const code = typeof row.code === 'string' ? row.code.trim() : '';
  const manufacturer = typeof row.manufacturer === 'string' ? row.manufacturer.trim() : '';
  const category = typeof row.category === 'string' ? row.category.trim() : '';

  if (!code || !manufacturer || !category) {
    throw new Error(`Inventory row ${rowNumber} requires code, manufacturer, and category.`);
  }

  for (const [field, value] of Object.entries(row)) {
    if (['code', 'manufacturer', 'category'].includes(field) || value === null || value === undefined || value === '') {
      continue;
    }
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new Error(`Inventory row ${rowNumber} has an invalid non-negative integer for ${field}.`);
    }
  }

  return { code, manufacturer, category };
}
