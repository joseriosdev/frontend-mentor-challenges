/** One "Label: value" line inside a <dl>: the label is the term, the value its description. */
export function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="inline font-semibold">{label}:</dt> <dd className="inline font-light">{value}</dd>
    </div>
  );
}
