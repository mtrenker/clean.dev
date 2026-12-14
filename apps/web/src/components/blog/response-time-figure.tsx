import { Fragment, type CSSProperties } from 'react';
import {
  desktopRatio,
  formatSeconds,
  SCALE_SECONDS,
  SYSTEMS,
  TASK_TIMINGS,
  type RequestTiming,
} from './basalt-qwen4-timings';
import { ScrollTable } from './scroll-table';
import styles from './response-time-figure.module.css';

function Bar({ label, timing }: { label: string; timing: RequestTiming }) {
  const { firstToken, total } = timing;
  // Scale with the measured values, not the rounded labels.
  const wait = (firstToken / total) * 100;
  const length = { '--elapsed': `${(total / SCALE_SECONDS) * 100}%` } as CSSProperties;
  return (
    <div className={styles.row}>
      <span>{label}</span>
      <span className={styles.track} aria-hidden="true">
        <span className={styles.bar} style={length}>
          <span className={styles.wait} style={{ width: `${wait}%` }} />
        </span>
      </span>
      <span className={styles.elapsed}>
        {formatSeconds(total)}
        <span className="sr-only"> total</span>
      </span>
      <span className={styles.share}>
        {Math.round(wait)}%<span className="sr-only"> of {formatSeconds(total)}</span>
      </span>
      <span className="sr-only">, {formatSeconds(firstToken)} before the first token</span>
    </div>
  );
}

function Scale() {
  return (
    <>
      <fieldset className={styles.mode}>
        <legend className="sr-only">Compare by</legend>
        <label>
          <input type="radio" name="response-time" value="elapsed" defaultChecked />
          Elapsed time
        </label>
        <label>
          <input type="radio" name="response-time" value="share" />
          Share of time
        </label>
      </fieldset>
      <p className={styles.note}>
        <span className={styles.elapsed}>
          All bars start at zero. Ratios compare only the two desktop runs: llama.cpp time
          divided by Basalt time.
        </span>
        <span className={styles.share}>
          Each bar is one full request. The percentage shows the wait for the first token.
        </span>
      </p>
      <div className={styles.key}>
        <span>
          <i className={styles.wait} />
          Before first token
        </span>
        <span>
          <i />
          After first token
        </span>
      </div>
      <div className={styles.axis} aria-hidden="true">
        <div className={styles.elapsed}>
          <div className={styles.ticks}>
            <span>0</span>
            <span>6</span>
            <span>12</span>
            <span>{SCALE_SECONDS} s</span>
          </div>
        </div>
        <div className={styles.share}>
          <div className={styles.ticks}>
            <span>0</span>
            <span>25</span>
            <span>50</span>
            <span>75</span>
            <span>100%</span>
          </div>
        </div>
        <span className={styles.elapsed}>Total</span>
        <span className={styles.share}>Wait</span>
      </div>
    </>
  );
}

function DataTable() {
  return (
    <details>
      <summary>Numbers behind the chart</summary>
      <ScrollTable label="Response time data">
        <table>
          <thead>
            <tr>
              <th scope="col">Task</th>
              {SYSTEMS.map(({ id, short }) => (
                <Fragment key={id}>
                  <th scope="col">{short} total</th>
                  <th scope="col">{short} first token</th>
                </Fragment>
              ))}
              <th scope="col">Desktop ratio<span className="sr-only">: llama.cpp over Basalt</span></th>
            </tr>
          </thead>
          <tbody>
            {TASK_TIMINGS.map((task) => (
              <tr key={task.id}>
                <th scope="row">{task.label}</th>
                {SYSTEMS.map(({ id }) => (
                  <Fragment key={id}>
                    <td>{formatSeconds(task[id].total)}</td>
                    <td>{formatSeconds(task[id].firstToken)}</td>
                  </Fragment>
                ))}
                <td>{desktopRatio(task)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollTable>
    </details>
  );
}

export function ResponseTimeFigure() {
  return (
    <figure className={`not-prose ${styles.figure}`}>
      <figcaption>
        <svg
          viewBox="0 0 16 18"
          width="27"
          height="30"
          aria-hidden="true"
          shapeRendering="crispEdges"
        >
          <path fill="var(--site-pink)" d="M1 0h14v2H1zm0 16h14v2H1z" />
          <path
            fill="var(--site-ink-mute)"
            d="M2 2h2v4h2v2H4V7H2zm10 0h2v5h-2v1h-2V6h2zM2 11h2v-1h2v2H4v4H2zm12 0v5h-2v-4h-2v-2h2v1z"
          />
          <path fill="var(--site-amber)" d="M5 4h6v2H9v2H7V6H5zm2 5h2v2H7z" />
          <path fill="var(--site-rust)" d="M5 14h2v-2h2v2h2v2H5z" />
        </svg>
        Time to a complete answer, thinking off
      </figcaption>
      <Scale />
      <ol>
        {TASK_TIMINGS.map((task) => (
          <li key={task.id}>
            <div className={styles.task}>
              <strong>{task.label}</strong>
              <span>{task.detail}</span>
              <b className={styles.elapsed}>
                <span className="sr-only">RTX 5090, llama.cpp time divided by Basalt time: </span>
                {desktopRatio(task)}
              </b>
            </div>
            {SYSTEMS.map(({ id, short }) => (
              <Bar key={id} label={short} timing={task[id]} />
            ))}
          </li>
        ))}
      </ol>
      <p className={styles.note}>
        {SYSTEMS.map(({ id, short, engine, hardware }) => (
          <span key={id} className={styles.system}>
            {short}: {engine} on the {hardware}
          </span>
        ))}
      </p>
      <p className={styles.note}>
        Each bar is the run with the median total time of three. Its striped part is that
        request&apos;s own wait before the first streamed token, measured by the client. The desktop
        runs use different weights and decoding settings.
      </p>
      <DataTable />
    </figure>
  );
}
