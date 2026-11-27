"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { offlineOrdersApi } from "@/features/orders/api";
import { offlineOrderQueries, useCreateOfflineOrder } from "@/features/orders/hooks";
import { offlineSalePath } from "@/features/orders/pos-routes";
import type { AdminOrderQuoteInput, OfflineOrderInput, PosProduct } from "@/features/orders/types";
import { usePermission } from "@/hooks/use-permission";
import { getErrorMessage } from "@/lib/api/errors";
import CustomerInfoSection from "./CustomerInfoSection";
import PaymentSummarySection from "./PaymentSummarySection";
import ProductForm from "./ProductForm";
import type { PosCartItem, PosFormValues } from "./types";

export default function CreateOfflineOrderPage() {
  const router = useRouter();
  const areas = useQuery(offlineOrderQueries.areas);
  const create = useCreateOfflineOrder();
  const canRead = usePermission("orders:read");
  const request = useRef<{ signature: string; id: string } | null>(null);
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [validatedDiscount, setValidatedDiscount] = useState(0);
  const [submitError, setSubmitError] = useState("");
  const form = useForm<PosFormValues>({
    defaultValues: {
      customerPhone: "",
      emergencyContactPhone: "",
      customerName: "",
      customerAddress: "",
      thanaId: "",
      paymentMethod: "CASH_ON_DELIVERY",
      discount: "0",
      paidAmount: "0",
    },
  });
  const [customerPhone, thanaId, discount, paidAmount, paymentMethod] = useWatch({
    control: form.control,
    name: ["customerPhone", "thanaId", "discount", "paidAmount", "paymentMethod"],
  });
  const items = cart.map(({ variantId, quantity }) => ({ variantId, quantity }));
  const quoteInput: AdminOrderQuoteInput = {
    items,
    shippingThanaId: thanaId || null,
    phone: appliedCoupon ? customerPhone : undefined,
    discountAmount: Number(discount),
    couponCode: appliedCoupon || undefined,
  };
  const quote = useQuery({
    ...offlineOrderQueries.quote(quoteInput),
    enabled: items.length > 0,
  });
  const validateCoupon = useMutation({
    mutationFn: (code: string) => offlineOrdersApi.quote({ items, phone: customerPhone, discountAmount: 0, couponCode: code }),
    meta: { silent: true },
    onSuccess: (result, code) => {
      setAppliedCoupon(code);
      setValidatedDiscount(Number(result.couponDiscount));
    },
  });

  const subtotal = quote.data ? Number(quote.data.subTotal) : cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const couponDiscount = Number(quote.data?.couponDiscount ?? Math.min(subtotal, validatedDiscount));
  const shippingCharge = Number(quote.data?.shippingCharge ?? 0);
  const total = Number(quote.data?.totalAmount ?? Math.max(0, subtotal - Number(discount) - couponDiscount));
  const invalidPaidAmount = !!quote.data && Number(paidAmount) > total;

  function updateQuantity(variantId: string, quantity: number) {
    setCart((current) => current.map((item) => item.variantId === variantId
      ? { ...item, quantity: Math.min(Math.max(1, Math.trunc(quantity)), Math.min(99, item.stock)) }
      : item,
    ));
  }

  function add(product: PosProduct) {
    if (product.stock <= 0) return;
    setCart((current) => {
      const existing = current.find((item) => item.variantId === product.variantId);
      if (!existing) return current.length < 50 ? [...current, { ...product, quantity: 1 }] : current;
      const quantity = Math.min(existing.quantity + 1, product.stock, 99);
      return current.map((item) => item.variantId === product.variantId ? { ...product, quantity } : item);
    });
  }

  async function submit(data: PosFormValues) {
    if (create.isPending || validateCoupon.isPending) return;
    if (!items.length) {
      setSubmitError("Add at least one product to the order.");
      return;
    }
    if (invalidPaidAmount || quote.error) return;
    if (!quote.data || quote.isFetching) return;
    setSubmitError("");
    const input: OfflineOrderInput = {
      ...quoteInput,
      customerName: data.customerName,
      phone: data.customerPhone,
      emergencyContactPhone: data.emergencyContactPhone,
      shippingAddress: data.customerAddress,
      fulfillmentType: "DELIVERY",
      paymentMethod: data.paymentMethod,
      paymentStatus: data.paymentMethod === "SSL_COMMERZ" ? "PENDING" : "UNPAID",
      paidAmount: Number(data.paidAmount),
      expectedTotal: total,
    };
    const signature = JSON.stringify(input);
    if (request.current?.signature !== signature) request.current = { signature, id: crypto.randomUUID() };
    try {
      const order = await create.mutateAsync({ ...input, requestId: request.current.id });
      router.push(canRead ? `/admin/orders/${order.id}` : "/admin");
    } catch {
      await quote.refetch();
    }
  }

  const error = quote.error
    ? getErrorMessage(quote.error)
    : invalidPaidAmount
      ? "Paid amount cannot exceed the total."
      : create.error
        ? getErrorMessage(create.error)
        : submitError || undefined;

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#f2ddd8] bg-[#fffaf9] p-5">
        <div>
          <p className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-[#ff625c]">POS workspace</p>
          <h1 className="mb-2 mt-1 text-[30px] font-bold leading-tight text-slate-900">Create offline order</h1>
          <p className="m-0 text-sm leading-6 text-slate-500">Search products, collect payment, and create a walk-in order.</p>
        </div>
        <button
          type="button"
          onClick={() => window.history.length > 1 ? router.back() : router.push(offlineSalePath)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-900"
        >
          <ArrowLeft size={18} /> Back
        </button>
      </header>
      <FormProvider {...form}>
        <form className="mt-5 grid grid-cols-1 items-start gap-3 xl:grid-cols-[260px_minmax(0,1fr)_280px]" onSubmit={form.handleSubmit(submit)}>
          <CustomerInfoSection
            divisions={areas.data ?? []}
            areasLoading={areas.isPending}
            areasError={areas.error ? getErrorMessage(areas.error) : undefined}
            couponCode={couponCode}
            appliedCoupon={appliedCoupon}
            couponDiscount={couponDiscount}
            couponError={validateCoupon.error ? getErrorMessage(validateCoupon.error, "Invalid coupon") : undefined}
            canApplyCoupon={!!couponCode.trim() && !!items.length}
            couponLoading={validateCoupon.isPending}
            onCouponChange={(code) => {
              setCouponCode(code);
              validateCoupon.reset();
            }}
            onApplyCoupon={() => validateCoupon.mutate(couponCode.trim().toUpperCase())}
            onRemoveCoupon={() => {
              setAppliedCoupon("");
              setCouponCode("");
              setValidatedDiscount(0);
            }}
          />
          <ProductForm
            cart={cart}
            onAdd={(product) => {
              setSubmitError("");
              add(product);
            }}
            onQuantityChange={updateQuantity}
            onRemove={(variantId) => setCart((current) => current.filter((item) => item.variantId !== variantId))}
          />
          <PaymentSummarySection
            subtotal={subtotal}
            couponDiscount={couponDiscount}
            shippingCharge={shippingCharge}
            total={total}
            paymentMethod={paymentMethod}
            discount={discount}
            paidAmount={paidAmount}
            submitting={form.formState.isSubmitting || create.isPending}
            updating={quote.isFetching || validateCoupon.isPending}
            error={error}
            onDiscountChange={(value) => form.setValue("discount", value)}
            onPaidAmountChange={(value) => form.setValue("paidAmount", value)}
            onPaymentMethodChange={(value) => form.setValue("paymentMethod", value)}
          />
        </form>
      </FormProvider>
    </>
  );
}
