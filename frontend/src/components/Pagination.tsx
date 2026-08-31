interface Props {
  page: number;
  totalPages: number;
  canPrev: boolean;
  canNext: boolean;
  onChange: (page: number) => void;
}

export function Pagination({ page, totalPages, canPrev, canNext, onChange }: Props) {
  if (totalPages <= 1) return null;

  return (
    <div className="pagination">
      <button type="button" disabled={!canPrev} onClick={() => onChange(page - 1)}>
        &larr; Prev
      </button>
      <span className="pagination-status">
        Page {page} of {totalPages}
      </span>
      <button type="button" disabled={!canNext} onClick={() => onChange(page + 1)}>
        Next &rarr;
      </button>
    </div>
  );
}
