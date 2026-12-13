import { useId, type ReactNode } from "react";

type FieldControlProps = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  className: string;
};

type EditorialFieldProps = {
  label: string;
  hint?: string;
  error?: string;
  children: (control: FieldControlProps) => ReactNode;
};

export function EditorialField({
  label,
  hint,
  error,
  children,
}: EditorialFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium wrap-anywhere">
        {label}
      </label>
      {children({
        id,
        "aria-describedby":
          [hintId, errorId].filter(Boolean).join(" ") || undefined,
        "aria-invalid": error ? true : undefined,
        className:
          "min-h-11 w-full min-w-0 rounded-md border border-[hsl(var(--outline))] bg-surface px-[12px] py-2 text-sm aria-invalid:border-destructive",
      })}
      {hint ? (
        <p id={hintId} className="text-sm wrap-anywhere text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm font-medium wrap-anywhere">
          Erro: {error}
        </p>
      ) : null}
    </div>
  );
}
