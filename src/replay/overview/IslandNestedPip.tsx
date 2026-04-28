/**
 * IslandNestedPip — `+N` grandchild count overlay anchored top-right of
 * an `<IslandSubCard>`. Designer §5.
 *
 * Caller is responsible for absolute-positioning the wrapper (so this
 * component stays presentational + testable). Caller passes the cap-9
 * count from `OverviewChild.nestedCount`; we render `9+` if 9.
 */

interface Props {
  count: number;
  /** Optional click handler (Designer §5: click pip → expanded overlay). */
  onClick?: () => void;
}

export function IslandNestedPip({ count, onClick }: Props) {
  if (count <= 0) return null;
  const label = count >= 9 ? '9+' : String(count);
  return (
    <button
      type="button"
      className="island-nested-pip"
      data-testid="island-nested-pip"
      data-count={count}
      onClick={onClick}
      aria-label={`${label} nested sub-agents`}
    >
      +{label}
    </button>
  );
}
