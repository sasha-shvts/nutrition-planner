import { Link } from 'react-router-dom';

const variants = {
  primary: 'bg-terracotta text-white hover:bg-terracotta-dark',
  secondary: 'border border-sand bg-white text-cocoa hover:bg-cream',
};

// З параметром to кнопка стає посиланням
export default function Button({ to, variant = 'primary', className = '', ...props }) {
  const classes = `inline-block cursor-pointer rounded-full px-5 py-2.5 text-center font-medium disabled:opacity-60 ${variants[variant]} ${className}`;
  return to ? <Link to={to} className={classes} {...props} /> : <button className={classes} {...props} />;
}
