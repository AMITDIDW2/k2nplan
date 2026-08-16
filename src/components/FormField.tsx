type FieldProps = {
  label: string;
  children: React.ReactNode;
};

export function Field({ label, children }: FieldProps) {
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="font-medium text-[var(--foreground)]">{label}</span>
      {children}
    </label>
  );
}

export const inputClassName =
  "w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--accent)]";

export const textareaClassName = `${inputClassName} min-h-24 resize-y`;
