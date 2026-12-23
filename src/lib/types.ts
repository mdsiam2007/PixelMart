export type Role = "buyer" | "seller" | "admin";
export type ProductStatus = "pending" | "approved" | "rejected" | "archived";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  profileImage?: string | null;
  role?: Role;
  status?: "active" | "blocked";
  phone?: string;
  bio?: string;
  [key: string]: unknown;
}

export interface Category {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  description?: string;
  isActive?: boolean;
  [key: string]: unknown;
}

export interface Product {
  id: string;
  _id?: string;
  sellerId: string;
  sellerName?: string;
  sellerProfileImage?: string | null;
  sellerVerified?: boolean;
  categoryId: string;
  categoryName?: string;
  name: string;
  slug?: string;
  shortDescription: string;
  fullDescription?: string;
  thumbnailUrl: string;
  previewImages?: string[];
  fileType: string;
  fileSize: string;
  regularPrice: number;
  discountPrice?: number | null;
  effectivePrice?: number;
  tags?: string[];
  status?: ProductStatus;
  rejectionReason?: string | null;
  totalSales?: number;
  averageRating?: number;
  reviewCount?: number;
  updateNotices?: Array<{ version: string; message: string; updatedAt: string }>;
  createdAt?: string;
  updatedAt?: string;
  reviews?: Review[];
  [key: string]: unknown;
}

export interface Review {
  id: string;
  _id?: string;
  productId: string;
  buyerId: string;
  buyerName?: string;
  reviewerName?: string;
  productName?: string;
  rating: number;
  comment: string;
  isRemoved?: boolean;
  moderationReason?: string | null;
  createdAt?: string;
  [key: string]: unknown;
}

export interface Creator {
  id: string;
  _id?: string;
  name: string;
  profileImage?: string | null;
  image?: string | null;
  productCount?: number;
  publishedProductCount?: number;
  verifiedBadge?: boolean;
  sellerVerification?: { verifiedBadge?: boolean; status?: string };
  [key: string]: unknown;
}

export interface OrderItem {
  productId: string;
  sellerId?: string;
  title: string;
  unitPrice: number;
  quantity: number;
  grossAmount?: number;
  platformCommission?: number;
  sellerNet?: number;
  thumbnailUrl?: string;
  updateNotices?: Array<{ version: string; message: string; updatedAt: string }>;
  [key: string]: unknown;
}

export interface Order {
  id: string;
  _id?: string;
  buyerId: string;
  buyerName?: string;
  buyerEmail?: string;
  items: OrderItem[];
  subtotal: number;
  couponCode?: string | null;
  discountAmount: number;
  finalAmount: number;
  paymentStatus: "pending" | "paid" | "failed" | "cancelled";
  orderStatus: string;
  gateway?: "stripe" | "sslcommerz";
  currency?: string;
  gatewayAmount?: number;
  gatewayCurrency?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface PageMeta {
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
}

export type AnyRecord = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
