interface BuildStampProps {
  percent: number;
}

/** A round "under construction" stamp: text runs around the edge, the share built sits inside. */
export function BuildStamp({ percent }: BuildStampProps) {
  const label =
    percent >= 100 ? "Degree complete" : `${percent}% of your degree is built`;
  return (
    <div className="stamp" role="img" aria-label={label}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <path
            id="stamp-circle"
            d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0"
          />
        </defs>
        <g className="stamp__ring">
          <text>
            <textPath href="#stamp-circle" textLength="488">
              {percent >= 100
                ? "★ DEGREE COMPLETE ★ CONGRATULATIONS "
                : "★ DEGREE UNDER CONSTRUCTION ★ BRICK BY BRICK "}
            </textPath>
          </text>
        </g>
      </svg>
      <div className="stamp__center" aria-hidden="true">
        <strong>{percent}%</strong>
        <span>built</span>
      </div>
    </div>
  );
}
