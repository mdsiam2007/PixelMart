"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dashboard-shell";
import { ErrorState, Panel, TableSkeleton, asArray } from "@/components/dashboard-widgets";
import { apiData, errorMessage } from "@/lib/api";
import type { Category } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { ProductForm, type ProductPayload } from "../product-form";

export default function SellerAddProductPage() {
  const router = useRouter();
  const categoriesQuery = useApi<Category[]>("/categories");
  const [busy, setBusy] = useState(false);

  async function submit(payload: ProductPayload) {
    setBusy(true);
    try {
      await apiData("/seller/products", { method: "POST", body: JSON.stringify(payload) });
      toast.success("Product submitted for admin approval");
      router.push("/dashboard/seller/products");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardShell role="seller" title="Add product" subtitle="New products go to admin review before they appear in the store.">
      {categoriesQuery.loading && <TableSkeleton />}
      {!categoriesQuery.loading && categoriesQuery.error && (
        <ErrorState message={categoriesQuery.error} onRetry={categoriesQuery.reload} />
      )}
      {!categoriesQuery.loading && !categoriesQuery.error && (
        <Panel title="Product details" subtitle="Use clear previews and an honest description — approved products sell better.">
          <ProductForm
            categories={asArray<Category>(categoriesQuery.data)}
            submitLabel="Submit for approval"
            busy={busy}
            onSubmit={submit}
            onCancel={() => router.push("/dashboard/seller/products")}
          />
        </Panel>
      )}
    </DashboardShell>
  );
}
