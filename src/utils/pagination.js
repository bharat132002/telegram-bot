function getPagination(query) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 200);
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function buildPaginationMeta(totalRecords, page, limit) {
  const totalPages = Math.max(Math.ceil(totalRecords / limit), 1);
  return {
    total_records: totalRecords,
    total_pages: totalPages,
    current_page: page,
    per_page: limit,
    next_page: page < totalPages ? page + 1 : null,
    prev_page: page > 1 ? page - 1 : null,
  };
}

module.exports = { getPagination, buildPaginationMeta };
