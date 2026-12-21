// Перемикач «не пропонувати цю страву» для меню та каталогу
export default function HideButton({ hidden, onToggle, disabled }) {
  return (
    <button
      type="button"
      onClick={() => onToggle(!hidden)}
      disabled={disabled}
      className="cursor-pointer py-1 text-sm text-cocoa-soft underline hover:text-terracotta disabled:opacity-50"
    >
      {hidden ? 'Знову пропонувати' : 'Не пропонувати цю страву'}
    </button>
  );
}
