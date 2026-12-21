export default function Message({ type = 'error', children }) {
  if (!children) return null;
  const colors = {
    error: 'bg-red-50 text-red-800',
    success: 'bg-green-50 text-green-800',
    warning: 'bg-amber-50 text-amber-900',
  }[type];
  return (
    <p role={type === 'error' ? 'alert' : 'status'} className={`rounded-2xl px-4 py-3 text-sm ${colors}`}>
      {children}
    </p>
  );
}
