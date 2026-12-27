function escapeCsvCell(value) {
  if (value === null || value === undefined) {
    return '""';
  }
  let str = String(value);
  // Neutralize spreadsheet formula injection characters
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

function productsToCsv(products) {
  const headers = [
    'ID',
    'Name',
    'SKU',
    'Brand',
    'Category',
    'Price',
    'Availability Status',
    'Short Description',
    'Full Description',
    'Manufacturer',
    'Model Number',
    'Material',
    'Color',
    'Weight',
    'Dimensions',
    'Size',
    'Tags',
    'Custom Specifications',
    'Image Count',
    'Featured Image URL',
    'Created At',
    'Updated At',
  ];

  const rows = products.map((product) => {
    const categoryName =
      product.category && typeof product.category === 'object'
        ? product.category.name || ''
        : '';
    const specsText = Array.isArray(product.specifications)
      ? product.specifications.map((s) => `${s.key}: ${s.value}`).join(' | ')
      : '';
    const tagsText = Array.isArray(product.tags) ? product.tags.join(', ') : '';

    return [
      product._id,
      product.name,
      product.sku || '',
      product.brand || '',
      categoryName,
      product.price !== null && product.price !== undefined ? product.price : '',
      product.availabilityStatus || '',
      product.shortDescription || '',
      product.description || '',
      product.manufacturer || '',
      product.modelNumber || '',
      product.material || '',
      product.color || '',
      product.weight || '',
      product.dimensions || '',
      product.size || '',
      tagsText,
      specsText,
      Array.isArray(product.images) ? product.images.length : 0,
      product.featuredImage || '',
      product.createdAt ? new Date(product.createdAt).toISOString() : '',
      product.updatedAt ? new Date(product.updatedAt).toISOString() : '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

module.exports = { productsToCsv, escapeCsvCell };
