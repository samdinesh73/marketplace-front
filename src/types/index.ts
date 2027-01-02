export type Role = 'CUSTOMER' | 'SELLER' | 'ADMIN';
export type SellerStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED';
export type DiscountType = 'PERCENTAGE' | 'FIXED';
export type OrderStatus = 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';

export interface SellerSummary {
  id: number;
  storeName: string;
  storeSlug: string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  description?: string | null;
  supportEmail?: string | null;
  supportPhone?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  commissionRate?: number;
  status?: SellerStatus;
  isVerified: boolean;
  accountHolderName?: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankIfscCode?: string | null;
  upiId?: string | null;
  gstNumber?: string | null;
  panNumber?: string | null;
  kycDocumentUrl?: string | null;
  kycStatus?: string;
  kycNotes?: string | null;
  productCount?: number;
  avgRating?: number;
  reviewCount?: number;
  createdAt?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  isActive?: boolean;
  emailVerified?: boolean;
  emailVerifiedAt?: string | null;
  createdAt?: string;
  seller?: SellerSummary | null;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  isActive: boolean;
  _count?: { products: number };
}

export interface VariationAttribute {
  id: number;
  name: string;
  values: string[];
}

export interface ProductVariant {
  id: number;
  productId: number;
  name: string;
  attributes?: Record<string, string> | null;
  sku: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  imageUrl?: string | null;
  gallery?: string[] | null;
  isActive: boolean;
}

export interface Review {
  id: number;
  rating: number;
  comment?: string | null;
  images?: string[] | null;
  createdAt: string;
  user: { id: number; name: string };
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  sku: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  imageUrl: string;
  gallery?: string[] | null;
  brand?: string | null;
  isFeatured: boolean;
  isActive: boolean;
  categoryId: number;
  sellerId?: number | null;
  category?: { id: number; name: string; slug: string };
  seller?: SellerSummary | null;
  variants?: ProductVariant[];
  avgRating?: number;
  reviewCount?: number;
  unitsSold?: number;
  discountPercent?: number;
  reviews?: Review[];
  createdAt?: string;
}

export interface CartSelectedOption {
  key: string;
  value: string;
  variantId?: number | null;
}

export interface CartItem {
  id?: number;
  productId: number;
  variantId?: number | null;
  variantKey?: string;
  selectedOptions?: CartSelectedOption[] | null;
  variant?: ProductVariant | null;
  quantity: number;
  product: Product;
}

export interface Coupon {
  id: number;
  code: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxUses?: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt?: string | null;
  sellerId?: number | null;
  seller?: { id: number; storeName: string; storeSlug: string } | null;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  sellerId?: number | null;
  variantId?: number | null;
  variantName?: string | null;
  productName: string;
  productImage: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  sellerStatus?: OrderStatus;
  commissionRate?: number;
  commissionAmount?: number;
  sellerEarning?: number;
  courierName?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  estimatedDelivery?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  seller?: { id: number; storeName: string; storeSlug: string } | null;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  taxAmount: number;
  total: number;
  couponCode?: string | null;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPostal: string;
  shippingCountry: string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  user?: { id: number; name: string; email: string };
  _count?: { items: number };
}

export interface StoreSetting {
  id: number;
  storeName: string;
  storeTagline: string;
  supportEmail: string;
  currencySymbol: string;
  taxRatePercent: number;
  flatShippingFee: number;
  freeShippingThreshold: number;
  defaultCommissionPercent?: number;
  allowSellerRegistration?: boolean;
}

export interface Banner {
  id: number;
  title: string;
  subtitle?: string | null;
  badge?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  secondaryCtaLabel?: string | null;
  secondaryCtaHref?: string | null;
  showTextOverlay: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
}
