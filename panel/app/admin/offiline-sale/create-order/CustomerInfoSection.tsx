import { Ticket, X } from "lucide-react";
import { useFormContext } from "react-hook-form";
import type { DeliveryDivision } from "@/features/delivery/api";
import { posMoney } from "../pos-ui";
import type { PosFormValues } from "./types";

const inputBase =
  "w-full rounded-md border px-4 py-3 text-sm outline-none transition focus:border-[#ff625c] focus:shadow-[0_0_0_4px_rgba(255,98,92,0.12)]";
const labelClass = "text-sm font-semibold text-slate-800";
const phonePattern = { value: /^\d{11}$/, message: "Please enter a valid 11-digit phone number" };
const fields = [
  { name: "customerPhone", label: "Customer Phone", placeholder: "Enter customer 11 digit mobile number", phone: true, max: 11 },
  { name: "emergencyContactPhone", label: "Emergency contact number", placeholder: "Enter a different 11 digit mobile number", phone: true, max: 11 },
  { name: "customerName", label: "Name", placeholder: "Name", phone: false, max: 100 },
] as const;

export default function CustomerInfoSection({
  divisions,
  areasLoading,
  areasError,
  couponCode,
  appliedCoupon,
  couponDiscount,
  couponError,
  canApplyCoupon,
  couponLoading,
  onCouponChange,
  onApplyCoupon,
  onRemoveCoupon,
}: {
  divisions: DeliveryDivision[];
  areasLoading: boolean;
  areasError?: string;
  couponCode: string;
  appliedCoupon: string;
  couponDiscount: number;
  couponError?: string;
  canApplyCoupon: boolean;
  couponLoading: boolean;
  onCouponChange: (code: string) => void;
  onApplyCoupon: () => void;
  onRemoveCoupon: () => void;
}) {
  const { register, formState: { errors } } = useFormContext<PosFormValues>();
  const areas = divisions.flatMap((division) => division.districts.flatMap((district) =>
    district.thanas.filter((thana) => thana.isDeliverable).map((thana) => ({
      id: thana.id,
      label: `${thana.name}, ${district.name}, ${division.name}`,
    })),
  ));

  function inputClass(name: keyof PosFormValues) {
    return `${inputBase} ${errors[name] ? "border-red-300 bg-red-50" : "border-slate-300 bg-white"}`;
  }

  return (
    <aside className="w-full xl:sticky xl:top-4 xl:self-start">
      <div className="overflow-hidden rounded-md border border-[#f2ddd8] bg-white">
        <div className="border-b border-slate-100 px-2 pt-3 pb-1">
          <h2 className="m-0 text-lg font-bold text-slate-900">Customer information</h2>
          <p className="mt-1 text-sm leading-5 text-slate-500">Walk-in customer delivery and contact details.</p>
        </div>
        <div className="space-y-2 p-2">
          {fields.map(({ name, label, placeholder, phone, max }) => (
            <div key={name} className="space-y-2">
              <label htmlFor={name} className={labelClass}>{label} <span className="text-secondary">*</span></label>
              <input
                id={name}
                type={phone ? "tel" : "text"}
                inputMode={phone ? "numeric" : undefined}
                maxLength={max}
                placeholder={placeholder}
                className={inputClass(name)}
                aria-invalid={!!errors[name]}
                aria-required
                {...register(name, {
                  required: `${label} is required`,
                  pattern: phone ? phonePattern : undefined,
                  minLength: phone ? undefined : { value: 2, message: "Name must be at least 2 characters" },
                  setValueAs: (value: string) => value.trim(),
                  validate: name === "emergencyContactPhone"
                    ? (value, values) => value !== values.customerPhone || "Emergency number must be different from customer phone."
                    : undefined,
                })}
              />
              {name === "emergencyContactPhone" && (
                <p className="text-xs text-slate-500">Use a number different from the customer phone.</p>
              )}
              {errors[name] && <p role="alert" className="text-xs text-red-600">{errors[name]?.message}</p>}
            </div>
          ))}
          <div className="space-y-2">
            <label htmlFor="customerAddress" className={labelClass}>Address <span className="text-secondary">*</span></label>
            <textarea
              id="customerAddress"
              placeholder="address"
              rows={3}
              maxLength={500}
              className={`${inputClass("customerAddress")} min-h-22 resize-y`}
              aria-invalid={!!errors.customerAddress}
              aria-required
              {...register("customerAddress", {
                required: "Address is required",
                minLength: { value: 5, message: "Address must be at least 5 characters" },
                setValueAs: (value: string) => value.trim(),
              })}
            />
            {errors.customerAddress && <p role="alert" className="text-xs text-red-600">{errors.customerAddress.message}</p>}
          </div>
          <div className="space-y-2">
            <label htmlFor="thanaId" className={labelClass}>Area / Thana <span className="text-secondary">*</span></label>
            <select
              id="thanaId"
              className={inputClass("thanaId")}
              disabled={areasLoading || areas.length === 0}
              aria-required
              aria-invalid={!!errors.thanaId}
              {...register("thanaId", { required: "Area / thana is required" })}
            >
              <option value="">{areasLoading ? "Loading deliverable areas..." : "Select area / thana"}</option>
              {areas.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
            {errors.thanaId && <p role="alert" className="text-xs text-red-600">{errors.thanaId.message}</p>}
            {areasError ? (
              <p role="alert" className="text-xs text-red-600">{areasError}</p>
            ) : !areasLoading && !areas.length ? (
              <p className="text-xs text-amber-600">No deliverable areas configured.</p>
            ) : (
              <p className="text-xs text-slate-500">Areas are loaded dynamically from delivery settings.</p>
            )}
          </div>
        </div>
      </div>
      <div className="mt-4 rounded-md border border-[#f2ddd8] bg-white p-3">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900">
          <Ticket size={20} className="text-[#ff625c]" /> Apply Coupon
        </h2>
        {appliedCoupon ? (
          <div className="flex items-center justify-between rounded-md border border-green-100 bg-green-50 p-3">
            <div>
              <p className="text-sm font-bold text-green-700">{appliedCoupon}</p>
              <p className="text-xs text-gray-600">{posMoney(couponDiscount)} off</p>
            </div>
            <button type="button" aria-label="Remove coupon" onClick={onRemoveCoupon} className="cursor-pointer text-gray-400 transition-colors hover:text-red-600">
              <X size={18} />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <input
              type="text"
              aria-label="Coupon code"
              maxLength={64}
              placeholder="Enter code (e.g. SAVE10)"
              className={`${inputBase} border-slate-300 bg-white uppercase`}
              value={couponCode}
              disabled={couponLoading}
              onChange={(event) => onCouponChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if (canApplyCoupon && !couponLoading) onApplyCoupon();
                }
              }}
            />
            <button
              type="button"
              disabled={!canApplyCoupon || couponLoading}
              onClick={onApplyCoupon}
              className="cursor-pointer rounded-md bg-[#ff625c] px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {couponLoading ? "Applying..." : "Apply"}
            </button>
            {couponError && <p role="alert" className="text-xs font-medium text-red-600">{couponError}</p>}
          </div>
        )}
      </div>
    </aside>
  );
}
