type Props = {
  label?: string;
  onClick: () => void;
  disabled?: boolean;
};

export default function AddButton({
  label = "Add",
  onClick,
  disabled,
}: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span aria-hidden>+</span>
      {label}
    </button>
  );
}
