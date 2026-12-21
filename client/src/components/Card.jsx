export default function Card({ as: Tag = 'div', className = '', ...props }) {
  return <Tag className={`rounded-3xl bg-white p-5 shadow-sm ${className}`} {...props} />;
}
