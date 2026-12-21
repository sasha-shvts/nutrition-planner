export default function Select({ label, children, ...props }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <select
        className="mt-1 w-full rounded-2xl border border-sand bg-white px-4 py-2.5 focus:outline-2 focus:outline-terracotta"
        {...props}
      >
        {children}
      </select>
    </label>
  );
}
