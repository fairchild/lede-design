'use client';

import * as React from 'react';
import { Disclosure } from '../disclosure';
import { Table } from '../table';
import { cn, withLabels } from '../cn';

export interface TrendPoint {
  /** When it was, in words, such as “Nov 3” or “October”. */
  label: string;
  value: number;
}
/** TrendChart's own words. Override any of them through `labels`; the rest stay English. */
export interface TrendChartLabels {
  /** Names the control that reads the plot a point at a time. */
  read: (title: string) => string;
  /** The level that holds every number. */
  numbers: string;
}
export const trendChartLabels: TrendChartLabels = { read: (title) => `${title}, point by point`, numbers: 'Show the numbers' };

export interface TrendChartProps {
  /** What's counted, such as “Orders each week”. */
  title: string;
  /** The takeaway in a sentence, such as “Up a third since October”. */
  summary: React.ReactNode;
  /** In order of time, oldest first. */
  points: TrendPoint[];
  /** `'line'` for a level that runs on, such as people signed in, and `'columns'` for a count per period. Default `'line'`. */
  kind?: 'line' | 'columns';
  /** Names the two columns of the numbers, such as `{ label: 'Week', value: 'Orders' }`. */
  columns: { label: string; value: string };
  /** A value in words. Default: the number in the browser's locale. */
  format?: (value: number) => string;
  /** Level of the title's heading. Default 3. */
  headingLevel?: 2 | 3 | 4;
  /** Words to use in place of the English defaults in `trendChartLabels`. */
  labels?: Partial<TrendChartLabels>;
  className?: string;
}

/** Round steps from the lowest value to the highest, zero among them: 0, 10, 20. */
export function trendTicks(values: number[]): number[] {
  const low = Math.min(0, ...values), high = Math.max(0, ...values);
  const rough = (high - low || 1) / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough)!;
  const first = Math.floor(low / step), last = Math.max(Math.ceil(high / step), first + 1);
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}

/**
 * One measure over time, as a line or columns from zero, under its takeaway. Pointing at the plot reads the nearest
 * point, and so do the arrow keys, through a native range input. The table under it holds every number.
 */
export function TrendChart({ title, summary, points, kind = 'line', columns, format, headingLevel = 3, labels, className }: TrendChartProps) {
  const l = withLabels(trendChartLabels, labels);
  const H = `h${headingLevel}` as 'h3';
  const id = React.useId();
  const [at, setAt] = React.useState<number>();
  const [reading, setReading] = React.useState(false);
  const plot = React.useRef<HTMLDivElement>(null);
  const say = format ?? ((value: number) => value.toLocaleString());
  const last = points.length - 1;
  const chosen = Math.min(at ?? last, last);
  const ticks = trendTicks(points.map((p) => p.value));
  const [low, high] = [ticks[0], ticks[ticks.length - 1]];
  const x = (i: number) => ((i + 0.5) / points.length) * 100;
  const y = (value: number) => ((high - value) / (high - low)) * 100;
  // The label over a point leans toward the middle, so one at either end stays inside the plot.
  const over = (i: number): React.CSSProperties => ({ left: `${x(i)}%`, bottom: `${100 - y(Math.max(points[i].value, 0))}%`, '--ld-trend-lean': `${-x(i)}%` } as React.CSSProperties);
  const point = (e: React.PointerEvent) => {
    const box = plot.current!.getBoundingClientRect();
    setAt(Math.max(0, Math.min(last, Math.floor(((e.clientX - box.left) / box.width) * points.length))));
    setReading(true);
  };
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');
  return (
    <section className={cn('ld-trend', className)} aria-labelledby={`${id}-title`}>
      <div className="ld-trend-head">
        <H id={`${id}-title`} className="ld-trend-title">{title}</H>
        <p className="ld-trend-summary">{summary}</p>
      </div>
      {points.length ? (
        <>
          <div className="ld-trend-body" dir="ltr">
            <div className="ld-trend-scale" aria-hidden="true">{[...ticks].reverse().map((tick) => <span key={tick}>{say(tick)}</span>)}</div>
            <div
              ref={plot}
              className="ld-trend-plot"
              data-kind={kind}
              onPointerMove={point}
              onPointerDown={point}
              onPointerLeave={() => setReading(false)}
              onPointerCancel={() => setReading(false)}
            >
              {ticks.map((tick) => <span key={tick} className="ld-trend-rule" data-zero={tick === 0 || undefined} style={{ top: `${y(tick)}%` }} />)}
              {kind === 'columns' ? points.map((p, i) => (
                <span
                  key={i}
                  className="ld-trend-column"
                  data-chosen={(reading && i === chosen) || undefined}
                  data-below={p.value < 0 || undefined}
                  style={{ left: `${x(i)}%`, width: `${70 / points.length}%`, top: `${y(Math.max(p.value, 0))}%`, height: `${y(Math.min(p.value, 0)) - y(Math.max(p.value, 0))}%` }}
                />
              )) : (
                <>
                  <svg className="ld-trend-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <polygon points={`${x(0)},${y(0)} ${line} ${x(last)},${y(0)}`} />
                    <polyline points={line} vectorEffect="non-scaling-stroke" />
                  </svg>
                  {reading ? <span className="ld-trend-hair" style={{ left: `${x(chosen)}%` }} /> : null}
                  <span className="ld-trend-dot" style={{ left: `${x(reading ? chosen : last)}%`, top: `${y(points[reading ? chosen : last].value)}%` }} />
                </>
              )}
              {reading ? (
                <span className="ld-trend-tip" style={over(chosen)} aria-hidden="true"><strong>{say(points[chosen].value)}</strong> {points[chosen].label}</span>
              ) : <span className="ld-trend-end" style={over(last)} aria-hidden="true">{say(points[last].value)}</span>}
              <input
                type="range"
                className="ld-trend-read"
                aria-label={l.read(title)}
                aria-valuetext={`${points[chosen].label}: ${say(points[chosen].value)}`}
                min={0}
                max={last}
                value={chosen}
                onChange={(e) => { if (!e.currentTarget.matches(':active')) { setAt(Number(e.currentTarget.value)); setReading(true); } }}
                onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setReading(true); }}
                onBlur={() => setReading(false)}
              />
            </div>
            <div className="ld-trend-span" aria-hidden="true"><span>{points[0].label}</span>{last > 0 ? <span>{points[last].label}</span> : null}</div>
          </div>
          <Disclosure variant="plain" headingLevel={Math.min(headingLevel + 1, 6) as 4} title={l.numbers} className="ld-trend-numbers">
            <Table.Root aria-labelledby={`${id}-title`}>
              <Table.Head><Table.Row><Table.HeaderCell>{columns.label}</Table.HeaderCell><Table.HeaderCell align="end">{columns.value}</Table.HeaderCell></Table.Row></Table.Head>
              <Table.Body>
                {points.map((p, i) => <Table.Row key={i}><Table.RowHeader>{p.label}</Table.RowHeader><Table.Cell align="end">{say(p.value)}</Table.Cell></Table.Row>)}
              </Table.Body>
            </Table.Root>
          </Disclosure>
        </>
      ) : null}
    </section>
  );
}
