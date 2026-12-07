export interface User {
  id: string;
  name: string | null;
  email: string;
  googleId: string | null;
  avatar: string | null;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Plan {
  id: string;
  name: string;
  description: string | null;
  /** Integer minor units: 49900 = ₹499.00 */
  price: number;
  currency: string;
  durationDays: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SubscriptionStatus =
  | 'active'
  | 'expired'
  | 'cancelled'
  | 'pending'
  | 'paused';

export interface Subscription {
  id: string;
  userId: string;
  planId: string;
  status: SubscriptionStatus;
  provider: 'cashfree' | 'razorpay';
  providerStatus: string | null;
  startsAt: string;
  expiresAt: string;
  createdAt: string;
  isCurrentlyActive: boolean;
  plan: Pick<
    Plan,
    'id' | 'name' | 'description' | 'price' | 'currency' | 'durationDays'
  >;
}

export type PaymentStatus =
  | 'pending'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'expired';

export interface PaymentAttempt {
  id: string;
  paymentId: string;
  attemptNumber: number;
  provider: 'cashfree' | 'razorpay';
  cashfreeOrderId: string;
  cashfreePaymentId: string | null;
  status: PaymentStatus;
  providerStatus: string | null;
  failureReason: string | null;
  expiresAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  userId: string;
  subscriptionId: string | null;
  planId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  provider: 'cashfree' | 'razorpay';
  providerStatus: string | null;
  failureReason: string | null;
  expiresAt: string | null;
  completedAt: string | null;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  cashfreeOrderId: string | null;
  cashfreePaymentId: string | null;
  createdAt: string;
  updatedAt: string;
  plan?: Pick<Plan, 'id' | 'name' | 'durationDays'>;
  attempts?: PaymentAttempt[];
}

export interface CreateOrderResponse {
  provider: 'cashfree';
  orderId: string;
  paymentSessionId: string;
  amount: number;
  currency: string;
  environment: 'sandbox' | 'production';
  paymentRecordId: string;
  plan: Pick<Plan, 'id' | 'name' | 'description' | 'durationDays'>;
}

export interface RetryOrderResponse extends CreateOrderResponse {
  reusedOrder: boolean;
  alreadyCompleted?: boolean;
  subscriptionId?: string;
  subscription?: Subscription;
}

export interface VerifyPaymentResponse {
  success: boolean;
  alreadyProcessed?: boolean;
  paymentId?: string;
  subscriptionId?: string;
  subscription?: Subscription;
  message?: string;
  status?: string;
}

export interface CreateSubscriptionResponse {
  subscriptionId: string;
  provider: 'cashfree';
  providerSubscriptionId: string;
  subscriptionSessionId: string | null;
  checkoutScriptUrl: string;
  environment: 'sandbox' | 'production';
  plan: Pick<Plan, 'id' | 'name' | 'durationDays' | 'price' | 'currency'>;
}
