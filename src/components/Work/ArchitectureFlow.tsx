import { ui } from "@/content";
import styles from "./Work.module.css";

/*
 * The architecture as a flow of steps, drawn as inline SVG from
 * architecture.steps. Two drawings, one shown at a time by a container query:
 * left to right where there is room, top to bottom where there isn't.
 */

const ROW_W = 480,
  ROW_H = 64,
  ROW_GAP = 24;
const COL_W = 280,
  COL_H = 44,
  COL_GAP = 28;

function Arrow({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  const dx = Math.sign(x2 - x1),
    dy = Math.sign(y2 - y1);
  // a small open head pointing along the line
  const head = dx
    ? `M${x2 - 6 * dx} ${y2 - 4} L${x2} ${y2} L${x2 - 6 * dx} ${y2 + 4}`
    : `M${x2 - 4} ${y2 - 6 * dy} L${x2} ${y2} L${x2 + 4} ${y2 - 6 * dy}`;
  return (
    <g className={styles.flowArrow}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <path d={head} />
    </g>
  );
}

export function ArchitectureFlow({ steps }: { steps: readonly string[] }) {
  const n = steps.length;
  const bw = (ROW_W - (n - 1) * ROW_GAP) / n;
  const colH = n * COL_H + (n - 1) * COL_GAP;
  return (
    <div className={styles.flow} role="img" aria-label={ui.work.architectureAria(steps)}>
      <svg className={styles.flowRow} viewBox={`0 0 ${ROW_W} ${ROW_H}`} aria-hidden focusable="false">
        {steps.map((s, i) => {
          const x = i * (bw + ROW_GAP);
          return (
            <g key={s}>
              <rect className={styles.flowBox} x={x + 0.5} y={0.5} width={bw - 1} height={ROW_H - 1} rx={10} />
              <text className={styles.flowText} x={x + bw / 2} y={ROW_H / 2 + 4} textAnchor="middle">
                {s}
              </text>
              {i < n - 1 && <Arrow x1={x + bw + 4} y1={ROW_H / 2} x2={x + bw + ROW_GAP - 4} y2={ROW_H / 2} />}
            </g>
          );
        })}
      </svg>
      <svg className={styles.flowCol} viewBox={`0 0 ${COL_W} ${colH}`} aria-hidden focusable="false">
        {steps.map((s, i) => {
          const y = i * (COL_H + COL_GAP);
          return (
            <g key={s}>
              <rect className={styles.flowBox} x={0.5} y={y + 0.5} width={COL_W - 1} height={COL_H - 1} rx={10} />
              <text className={styles.flowText} x={COL_W / 2} y={y + COL_H / 2 + 4} textAnchor="middle">
                {s}
              </text>
              {i < n - 1 && <Arrow x1={COL_W / 2} y1={y + COL_H + 4} x2={COL_W / 2} y2={y + COL_H + COL_GAP - 4} />}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
