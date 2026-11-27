import ToolImage from './ToolImage.jsx';

export default function CategoryChip({ categoryKey, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`flex items-center gap-2 whitespace-nowrap rounded-full border py-1.5 pr-4 text-sm font-semibold transition
        ${categoryKey ? 'pl-1.5' : 'pl-4'}
        ${active ? 'border-brand bg-brand-light text-brand-dark' : 'border-gray-200 bg-white text-gray-700 hover:border-brand'}`}
    >
      {categoryKey && <ToolImage category={categoryKey} className="h-7 w-7 rounded-full" />}
      {label}
    </button>
  );
}
