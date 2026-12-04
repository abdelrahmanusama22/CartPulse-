/** Cursor pagination used by storefront list endpoints. */
export interface Pagination {
  next_cursor: string | null;
  has_more: boolean;
}

export interface ListResponse<T> {
  data: T[];
  pagination: Pagination;
}

/** Page-number pagination used by admin list endpoints. */
export interface PagePagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  has_more: boolean;
}
