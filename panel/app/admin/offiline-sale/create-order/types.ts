import type { AdminOrderInput, PosProduct } from "@/features/orders/types";

export type PosPaymentMethod = Extract<AdminOrderInput["paymentMethod"], "CASH_ON_DELIVERY" | "SSL_COMMERZ">;
export type PosFormValues = {
  customerPhone: string;
  emergencyContactPhone: string;
  customerName: string;
  customerAddress: string;
  thanaId: string;
  paymentMethod: PosPaymentMethod;
  discount: string;
  paidAmount: string;
};

export type PosCartItem = PosProduct & { quantity: number };
