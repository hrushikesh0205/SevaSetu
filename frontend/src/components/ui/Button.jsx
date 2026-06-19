export default function Button({ children, type = 'button', variant = 'primary', className = '', ...props }) {
  const baseClasses = 'px-6 py-2 font-semibold rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2';
  const variants = {
    primary: 'bg-emerald-600 text-white shadow-sm hover:shadow-md hover:bg-emerald-700 transform hover:-translate-y-0.5',
    secondary: 'bg-white text-emerald-700 border border-emerald-200 shadow-sm hover:bg-emerald-50 hover:border-emerald-300',
    outline: 'border-2 border-emerald-600 text-emerald-700 shadow-sm hover:bg-emerald-50 hover:border-emerald-700',
  };
  return (
    <button
      type={type}
      className={`${baseClasses} ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

