import styles from "./TerminalOverlay.module.css";

export function TerminalOverlay() {
  return (
    <div className={styles.labels} aria-hidden="true">
      <div className={`${styles.label} ${styles.status}`} data-reveal>
        <p>&gt; bsides_delhi()</p>
        <p>&gt; year = 2027</p>
        <p>&gt; status = <span className={styles.accent}>active</span></p>
      </div>
      <div className={`${styles.label} ${styles.coordinates}`} data-reveal>
        <span className={`${styles.corner} ${styles.topLeft}`}>┌</span>
        <span className={`${styles.corner} ${styles.topRight}`}>┐</span>
        <p>28.6139° N</p>
        <p>77.2090° E</p>
        <span className={`${styles.corner} ${styles.bottomLeft}`}>└</span>
        <span className={`${styles.corner} ${styles.bottomRight}`}>┘</span>
      </div>
      <div className={`${styles.label} ${styles.channels}`} data-reveal>
        <p>[ recon ]</p>
        <p>[ exploit ]</p>
        <p>[ research ]</p>
        <p>[ community ]</p>
      </div>
      <p className={`${styles.label} ${styles.chevrons}`} data-reveal>&gt;&gt;&gt;</p>
    </div>
  );
}
