
import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";

import { ArrowLeft, PackagePlus } from "lucide-react";
import ProductEditor from "@/components/admin/ProductEditor";

export const Route = createFileRoute(
  "/_authenticated/admin/products/new"
)({
  component: NewProductPage,
});

function NewProductPage() {
  const navigate = useNavigate();

  const emptyProduct = {
    id: "",
    name: "",
    slug: "",
    category_id: "",
    short_description: "",
    description: "",

    seo_title: "",
    seo_description: "",
    seo_keywords: "",

    image_url: "",

    price: 0,
    compare_at_price: 0,

    stock: 0,

    warranty: "",
    material: "",
    dimensions: "",
    color: "",
    light_source: "",
    power_source: "",

    featured: false,
    best_seller: false,
    top_seller: false,

    plug_type: "",
    mobile_gallery: [],
    included_in_box: [],
  };

  function handleSaved(id?: string) {
    if (!id) return;

    navigate({
      to: "/admin/products/$id",
      params: { id },
    });
  }

  return (
    <main className="min-h-screen bg-[#F7F7F8] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1440px]">

        {/* Breadcrumb */}
        <div className="mb-6">
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#777777] transition hover:text-black"
          >
            <ArrowLeft size={16} />
            Quay lại danh sách sản phẩm
          </Link>
        </div>

        {/* Page heading */}
        <header className="mb-8 flex flex-col gap-4 border-b border-[#EAEAEA] pb-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#E8E8E8] bg-white text-[#252525] shadow-sm">
              <PackagePlus size={22} strokeWidth={1.7} />
            </div>

            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#888888]">
                INFIBETTER / PRODUCT MANAGEMENT
              </p>

              <h1 className="text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
                Thêm sản phẩm
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-[#777777]">
                Tạo sản phẩm mới và thiết lập thông tin, hình ảnh,
                giá bán, tồn kho và nội dung SEO.
              </p>
            </div>
          </div>

          <div className="hidden text-right sm:block">
            <p className="text-xs font-medium text-[#999999]">
              PRODUCT MANAGEMENT
            </p>

            <p className="mt-1 text-sm font-semibold text-[#252525]">
              New product
            </p>
          </div>
        </header>

        {/* Product editor */}
        <section className="rounded-2xl border border-[#EAEAEA] bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.025)] sm:p-6 lg:p-8">
          <ProductEditor
            product={emptyProduct}
            onSaved={handleSaved}
          />
        </section>

      </div>
    </main>
  );
}
