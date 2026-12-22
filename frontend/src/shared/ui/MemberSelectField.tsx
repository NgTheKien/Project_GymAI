import { useEffect, useState } from "react";
import { directoryApi, type MemberOption } from "../api/directoryApi";

export function MemberSelectField({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (memberId: string) => void;
  label: string;
  placeholder: string;
}) {
  const [options, setOptions] = useState<MemberOption[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    directoryApi.listMemberOptions().then((list) => {
      if (!active) return;
      setOptions(list);
      setLoaded(true);
      if (!value && list[0]) {
        onChange(String(list[0].id));
      }
    });
    return () => {
      active = false;
    };
  }, [onChange, value]);

  if (loaded && options.length > 0) {
    return (
      <label className="gf-field">
        <span className="gf-field__label">{label}</span>
        <select
          className="select"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
        >
          <option value="">{placeholder}</option>
          {options.map((m) => (
            <option key={m.id} value={String(m.id)}>
              {m.fullName} {m.email ? `(${m.email})` : `#${m.id}`}
            </option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <label className="gf-field">
      <span className="gf-field__label">{label} (ID)</span>
      <input
        className="input"
        type="number"
        min={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="1"
        required
      />
    </label>
  );
}
