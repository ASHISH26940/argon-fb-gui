import { InputHTMLAttributes } from "react";

const inputCls = "w-full px-3 py-2 bg-white border border-[#EBE5CE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#DDA15E] focus:border-transparent text-[#283618]";

interface FormInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
}

export function FormInput({ label, icon, className = "", ...props }: FormInputProps) {
  return (
    <div className="space-y-2">
      {label && (
        <label className="text-sm font-medium text-[#283618]">
          {icon && <span className="inline mr-1">{icon}</span>}
          {label}
        </label>
      )}
      <input className={`${inputCls} ${className}`} {...props} />
    </div>
  );
}
