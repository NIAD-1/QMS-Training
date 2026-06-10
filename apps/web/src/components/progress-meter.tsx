export function ProgressMeter({ value, label }: { value: number; label?: string }) {
  return (
    <div className="progress-meter" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <span className="progress-meter-fill" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  )
}
