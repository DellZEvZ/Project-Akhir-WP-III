// Kolom isian bergaya Bootstrap dengan ikon dan pesan galat per kolom.
export default function Field({
    label,
    name,
    type = "text",
    icon,
    placeholder,
    defaultValue,
    galat,
    required = true,
    autoComplete,
    minLength,
}: {
    label: string;
    name: string;
    type?: string;
    icon: string;
    placeholder?: string;
    defaultValue?: string;
    galat?: string;
    required?: boolean;
    autoComplete?: string;
    minLength?: number;
}) {
    return (
        <div className="mb-3">
            <label className="form-label small" htmlFor={name}>
                {label}
            </label>
            <div className="input-group">
                <span className="input-group-text">
                    <i className={`bi ${icon}`} />
                </span>
                <input
                    id={name}
                    name={name}
                    type={type}
                    className={`form-control${galat ? " is-invalid" : ""}`}
                    placeholder={placeholder}
                    defaultValue={defaultValue}
                    required={required}
                    autoComplete={autoComplete}
                    minLength={minLength}
                />
            </div>
            {galat && <small className="text-danger">{galat}</small>}
        </div>
    );
}
