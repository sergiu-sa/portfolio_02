// A lab entry's own links, out to where it lives, each in a new tab.
export default function LabLinks({ links }) {
  return links.map(({ label, href }) => (
    <a
      key={href}
      className="btn btn--ghost"
      href={href}
      target="_blank"
      rel="noreferrer"
    >
      {label}{' '}
      <span className="arrow" aria-hidden="true">
        ↗
      </span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ));
}
