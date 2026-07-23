export default function CategoryChip({ icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2.5 text-sm font-semibold transition
        ${active ? 'border-brand bg-brand-light text-brand-dark' : 'border-gray-200 bg-white text-gray-700 hover:border-brand'}`}
    >
      <span>{icon}</span> {label}
    </button>
  );
}
