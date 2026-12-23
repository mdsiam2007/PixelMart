import type { Product } from "./types";

export interface RecentProduct {
  id: string;
  name: string;
  thumbnailUrl: string;
  previewImages?: string[];
  categoryName?: string;
  sellerName?: string;
  sellerVerified?: boolean;
  fileType: string;
  shortDescription: string;
  regularPrice: number;
  discountPrice?: number | null;
  averageRating?: number;
  reviewCount?: number;
  totalSales?: number;
}

const KEY = "pixelmart-recently-viewed";
const MAX = 12;

export function readRecentlyViewed(): RecentProduct[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecentProduct =>
        Boolean(item) && typeof item === "object" && typeof (item as RecentProduct).id === "string",
    );
  } catch {
    return [];
  }
}

export function trackRecentlyViewed(product: Product) {
  try {
    const snapshot: RecentProduct = {
      id: product.id,
      name: product.name,
      thumbnailUrl: product.thumbnailUrl,
      previewImages: product.previewImages?.slice(0, 4),
      categoryName: product.categoryName,
      sellerName: product.sellerName,
      sellerVerified: product.sellerVerified,
      fileType: product.fileType,
      shortDescription: product.shortDescription,
      regularPrice: product.regularPrice,
      discountPrice: product.discountPrice,
      averageRating: product.averageRating,
      reviewCount: product.reviewCount,
      totalSales: product.totalSales,
    };
    const next = [snapshot, ...readRecentlyViewed().filter((item) => item.id !== product.id)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage may be unavailable (private mode) — recently viewed is optional.
  }
}

export function clearRecentlyViewed() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

/** Adapt a snapshot to the Product shape cards/quick-view expect. */
export function recentToProduct(item: RecentProduct): Product {
  return {
    ...item,
    sellerId: "",
    categoryId: "",
    fileSize: "",
  };
}
