// A plain device frame. Several shots stack in one cell, so one can cross-fade over another.
export default function Phone({
  shots,
  className = '',
  loading = 'lazy',
  children,
  ...rest
}) {
  return (
    <div className={`lab-phone ${className}`.trim()} {...rest}>
      {children}
      {shots.map((shot, i) => (
        <img
          key={shot.src}
          src={shot.src}
          alt={shot.alt ?? ''}
          data-shot={i}
          width="780"
          height="1688"
          loading={loading}
          decoding="async"
        />
      ))}
    </div>
  );
}
