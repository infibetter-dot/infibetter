import { useEffect, useMemo, useState } from "react";
import { ChevronUp, ChevronDown, Eye, ExternalLink, Save, Smartphone, ImagePlus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import ProductEditorRichText from "./ProductEditorRichText";
import ProductSeo from "./ProductSeo";
import ProductGallery from "./ProductGallery";
import ProductSpecification from "./ProductSpecification";
import ProductUSP from "./ProductUSP";
import ProductColors from "./ProductColors";
import ProductFAQs from "./ProductFAQs";
import ProductCompatibility from "./ProductCompatibility";

// INFIBETTER: giá gốc trong database luôn là USD.
// VND chỉ dùng để hiển thị tham khảo cho admin.
const USD_TO_VND = 25500;

type IncludedBoxItem = {
  name: string;
  quantity: number;
  image_url: string;
};

type CloserLookFeature = {
  id: string;
  x: number;
  y: number;
  title: string;
  description: string;
  image_url: string;
  sort_order: number;
};

type CloserLookData = {
  image_url: string;
  features: CloserLookFeature[];
};

type PerformanceItem = {
  id: string;
  eyebrow: string;
  headline: string;
  description: string;
  image_url: string;
  sort_order: number;
};

type PerformanceContent = {
  eyebrow: string;
  headline: string;
  description: string;
  items: PerformanceItem[];
};

type Props = {
  product: any;
  onSaved: (id?: string) => void;
  collapse?: () => void;
};

function formatUSD(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatVND(value: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format((Number(value) || 0) * USD_TO_VND);
}

export default function ProductEditor({
  product,
  onSaved,
  collapse,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [colorVersion, setColorVersion] = useState(0);
  const [specificationCollapsed, setSpecificationCollapsed] = useState(false);
  const [uspCollapsed, setUspCollapsed] = useState(false);
  const [colorsCollapsed, setColorsCollapsed] = useState(false);
  const [name, setName] = useState(product.name ?? "");
  const [shortDescription, setShortDescription] = useState(
  product.short_description ?? ""
);

const [description, setDescription] = useState(
  product.description ?? ""
);

  const [seoTitle, setSeoTitle] = useState(
    product.seo_title ?? ""
  );

  const [seoDescription, setSeoDescription] = useState(
    product.seo_description ?? ""
  );

  const [seoKeywords, setSeoKeywords] = useState(
    product.seo_keywords ?? ""
  );

  const [price, setPrice] = useState(product.price ?? 0);

  const [comparePrice, setComparePrice] = useState(
    product.compare_at_price ?? 0
  );

  const [stock, setStock] = useState(product.stock ?? 0);
  const [featured, setFeatured] = useState(
  product.featured ?? false
);

const [bestSeller, setBestSeller] = useState(
  product.best_seller ?? false
);

const [topSeller, setTopSeller] = useState(
  product.top_seller ?? false
);
  const [categoryId, setCategoryId] = useState(
    product.category_id ?? ""
  );

  const [parentCategoryId, setParentCategoryId] = useState("");

  const [categories, setCategories] = useState<any[]>([]);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryModalMode, setCategoryModalMode] = useState<
    "parent" | "child"
  >("child");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(null);

  const [plugTypes, setPlugTypes] = useState<string[]>(
    Array.isArray(product.plug_type)
      ? product.plug_type
      : typeof product.plug_type === "string" && product.plug_type
        ? product.plug_type.split(",").map((item: string) => item.trim()).filter(Boolean)
        : []
  );

  const [imageUrl, setImageUrl] = useState(
    product.image_url ?? ""
  );

  // Mobile-only gallery URLs; image files are stored on Cloudflare R2.
  const [mobileGalleryImages, setMobileGalleryImages] = useState<string[]>(() =>
    Array.isArray(product.mobile_gallery)
      ? product.mobile_gallery.filter((url: unknown): url is string =>
          typeof url === "string" && url.trim().length > 0
        )
      : []
  );
  const [uploadingMobileGallery, setUploadingMobileGallery] = useState(false);
  const [mobileGalleryCollapsed, setMobileGalleryCollapsed] = useState(false);
  // Take a Closer Look is stored independently in products.take_a_closer_look.
  const [closerLook, setCloserLook] = useState<CloserLookData>(() => {
    const saved = product.take_a_closer_look;
    const rawFeatures = Array.isArray(saved?.features) ? saved.features : [];
    return {
      image_url: typeof saved?.image_url === "string" ? saved.image_url : "",
      features: rawFeatures.map((item: any, index: number) => ({
        id: typeof item?.id === "string" ? item.id : `closer-feature-${index + 1}`,
        x: Math.min(100, Math.max(0, Number(item?.x) || 0)),
        y: Math.min(100, Math.max(0, Number(item?.y) || 0)),
        title: typeof item?.title === "string" ? item.title : "",
        description: typeof item?.description === "string" ? item.description : "",
        image_url: typeof item?.image_url === "string" ? item.image_url : "",
        sort_order: Number.isFinite(Number(item?.sort_order)) ? Number(item.sort_order) : index,
      })).sort((a: CloserLookFeature, b: CloserLookFeature) => a.sort_order - b.sort_order),
    };
  });
  const [uploadingCloserLookImage, setUploadingCloserLookImage] = useState(false);
  const [uploadingCloserLookFeature, setUploadingCloserLookFeature] = useState<string | null>(null);
  const [activeCloserLookFeature, setActiveCloserLookFeature] = useState(0);
  const [addingCloserLookHotspot, setAddingCloserLookHotspot] = useState(false);

  // Brand Story is independent from Mobile Gallery, Lifestyle and Closer Look.
  const [brandStoryImages, setBrandStoryImages] = useState<string[]>(() => {
    const saved = product.brand_story_images;
    let raw: any[] = [];
    if (Array.isArray(saved)) raw = saved;
    else if (Array.isArray(saved?.images)) raw = saved.images;
    else if (typeof saved === "string" && saved.trim()) {
      try {
        const parsed = JSON.parse(saved);
        raw = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.images) ? parsed.images : [];
      } catch { raw = []; }
    }
    return raw.map((item: any) => typeof item === "string" ? item : item?.image_url || item?.url || "")
      .filter((url: unknown): url is string => typeof url === "string" && url.trim().length > 0);
  });
  const [brandStoryHeadline, setBrandStoryHeadline] = useState(product.brand_story_headline ?? "Power your everyday.");
  const [brandStoryDescription, setBrandStoryDescription] = useState(product.brand_story_description ?? "");
  const [brandStoryButtonText, setBrandStoryButtonText] = useState(product.brand_story_button_text ?? "Watch the film");
  const [brandStoryButtonUrl, setBrandStoryButtonUrl] = useState(product.brand_story_button_url ?? "#product-videos");
  const [uploadingBrandStoryImages, setUploadingBrandStoryImages] = useState(false);
  const [brandStoryCollapsed, setBrandStoryCollapsed] = useState(false);

  // Performance is an independent editorial section managed from this editor.
  const [performanceContent, setPerformanceContent] = useState<PerformanceContent>(() => {
    const saved = product.performance_content;
    const raw = typeof saved === "string" ? (() => { try { return JSON.parse(saved); } catch { return {}; } })() : (saved || {});
    const items = Array.isArray(raw.items) ? raw.items : [];
    return {
      eyebrow: typeof raw.eyebrow === "string" ? raw.eyebrow : "Performance",
      headline: typeof raw.headline === "string" ? raw.headline : "",
      description: typeof raw.description === "string" ? raw.description : "",
      items: items.map((item: any, index: number) => ({
        id: typeof item?.id === "string" ? item.id : `performance-${index + 1}`,
        eyebrow: typeof item?.eyebrow === "string" ? item.eyebrow : "",
        headline: typeof item?.headline === "string" ? item.headline : "",
        description: typeof item?.description === "string" ? item.description : "",
        image_url: typeof item?.image_url === "string" ? item.image_url : "",
        sort_order: Number.isFinite(Number(item?.sort_order)) ? Number(item.sort_order) : index,
      })).sort((a: PerformanceItem, b: PerformanceItem) => a.sort_order - b.sort_order),
    };
  });
  const [uploadingPerformanceItem, setUploadingPerformanceItem] = useState<string | null>(null);

  async function uploadBrandStoryImages(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const files = Array.from(input.files ?? []);
    if (!files.length) return;
    if (files.some((file) => !file.type.startsWith("image/"))) {
      toast.error("Vui lòng chỉ chọn file hình ảnh."); input.value = ""; return;
    }
    if (files.some((file) => file.size > 10 * 1024 * 1024)) {
      toast.error("Mỗi ảnh không được vượt quá 10MB."); input.value = ""; return;
    }
    if (!product?.id) {
      toast.error("Vui lòng lưu sản phẩm trước khi upload ảnh."); input.value = ""; return;
    }
    try {
      setUploadingBrandStoryImages(true);
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("productId", product.id);
        formData.append("galleryType", "brand-story");
        const response = await fetch("/api/upload-r2", { method: "POST", body: formData });
        const result = await response.json();
        if (!response.ok || !result.success || !result.url) {
          throw new Error(result.error || result.detail || "Upload Brand Story lên Cloudflare R2 thất bại.");
        }
        uploadedUrls.push(result.url);
      }
      setBrandStoryImages((current) => [...current, ...uploadedUrls]);
      toast.success(`Đã tải ${uploadedUrls.length} ảnh Brand Story lên Cloudflare R2.`);
    } catch (error: any) {
      toast.error(error?.message || "Upload ảnh Brand Story thất bại.");
    } finally {
      setUploadingBrandStoryImages(false);
      input.value = "";
    }
  }

  function moveBrandStoryImage(index: number, direction: -1 | 1) {
    setBrandStoryImages((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function moveMobileGalleryImage(index: number, direction: -1 | 1) {
    setMobileGalleryImages((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }


  function updatePerformanceItem(index: number, key: keyof PerformanceItem, value: string) {
    setPerformanceContent((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item),
    }));
  }

  function addPerformanceItem() {
    const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `performance-${Date.now()}`;
    setPerformanceContent((current) => ({
      ...current,
      items: [...current.items, { id, eyebrow: "", headline: "", description: "", image_url: "", sort_order: current.items.length }],
    }));
  }

  function movePerformanceItem(index: number, direction: -1 | 1) {
    setPerformanceContent((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.items.length) return current;
      const items = [...current.items];
      [items[index], items[target]] = [items[target], items[index]];
      return { ...current, items: items.map((item, sort_order) => ({ ...item, sort_order })) };
    });
  }

  async function uploadPerformanceImage(index: number, event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Vui lòng chọn file hình ảnh.");
      input.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Ảnh không được vượt quá 10MB.");
      input.value = "";
      return;
    }
    if (!product?.id) {
      toast.error("Vui lòng lưu sản phẩm trước khi upload ảnh.");
      input.value = "";
      return;
    }
    const itemId = performanceContent.items[index]?.id;
    if (!itemId) return;
    try {
      setUploadingPerformanceItem(itemId);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("productId", product.id);
      formData.append("galleryType", "performance");
      const response = await fetch("/api/upload-r2", { method: "POST", body: formData });
      const result = await response.json();
      if (!response.ok || !result.success || !result.url) {
        throw new Error(result.error || result.detail || "Upload ảnh Performance lên Cloudflare R2 thất bại.");
      }
      setPerformanceContent((current) => ({
        ...current,
        items: current.items.map((item) => item.id === itemId ? { ...item, image_url: result.url } : item),
      }));
      toast.success("Đã tải ảnh Performance lên Cloudflare R2.");
    } catch (error: any) {
      toast.error(error?.message || "Upload ảnh thất bại.");
    } finally {
      setUploadingPerformanceItem(null);
      input.value = "";
    }
  }

  async function uploadMobileGalleryImages(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const files = Array.from(input.files ?? []);
    if (!files.length) return;
    if (files.some((file) => !file.type.startsWith("image/"))) {
      toast.error("Vui lòng chỉ chọn file hình ảnh."); input.value = ""; return;
    }
    if (files.some((file) => file.size > 10 * 1024 * 1024)) {
      toast.error("Mỗi ảnh không được vượt quá 10MB."); input.value = ""; return;
    }
    try {
      setUploadingMobileGallery(true);
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("productId", product.id);
        formData.append("galleryType", "mobile");
        const response = await fetch("/api/upload-r2", { method: "POST", body: formData });
        const result = await response.json();
        if (!response.ok || !result.success || !result.url) {
          throw new Error(result.error || result.detail || "Upload ảnh mobile lên Cloudflare R2 thất bại.");
        }
        uploadedUrls.push(result.url);
      }
      setMobileGalleryImages((current) => [...current, ...uploadedUrls]);
      toast.success(`Đã tải ${uploadedUrls.length} ảnh mobile lên Cloudflare R2.`);
    } catch (error: any) {
      toast.error(error?.message || "Upload ảnh mobile thất bại.");
    } finally {
      setUploadingMobileGallery(false); input.value = "";
    }
  }

  function moveMobileGalleryImage(index: number, direction: -1 | 1) {
    setMobileGalleryImages((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function uploadCloserLookImage(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Vui lòng chọn file hình ảnh.");
      input.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Ảnh không được vượt quá 10MB.");
      input.value = "";
      return;
    }
    if (!product?.id) {
      toast.error("Vui lòng lưu sản phẩm trước khi upload ảnh.");
      input.value = "";
      return;
    }
    try {
      setUploadingCloserLookImage(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("productId", product.id);
      formData.append("galleryType", "take-a-closer-look");
      const response = await fetch("/api/upload-r2", { method: "POST", body: formData });
      const result = await response.json();
      if (!response.ok || !result.success || !result.url) {
        throw new Error(result.error || result.detail || "Upload ảnh lên Cloudflare R2 thất bại.");
      }
      setCloserLook((current) => ({ ...current, image_url: result.url, features: current.features }));
      toast.success("Đã tải ảnh Take a Closer Look lên Cloudflare R2.");
    } catch (error: any) {
      toast.error(error?.message || "Upload ảnh thất bại.");
    } finally {
      setUploadingCloserLookImage(false);
      input.value = "";
    }
  }

  async function uploadCloserLookFeatureImage(index: number, event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Vui lòng chọn file hình ảnh.");
      input.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Ảnh không được vượt quá 10MB.");
      input.value = "";
      return;
    }
    if (!product?.id) {
      toast.error("Vui lòng lưu sản phẩm trước khi upload ảnh.");
      input.value = "";
      return;
    }
    const featureId = closerLook.features[index]?.id;
    if (!featureId) return;
    try {
      setUploadingCloserLookFeature(featureId);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("productId", product.id);
      formData.append("galleryType", "take-a-closer-look-feature");
      const response = await fetch("/api/upload-r2", { method: "POST", body: formData });
      const result = await response.json();
      if (!response.ok || !result.success || !result.url) {
        throw new Error(result.error || result.detail || "Upload ảnh tính năng lên Cloudflare R2 thất bại.");
      }
      setCloserLook((current) => ({
        ...current,
        features: current.features.map((feature) => feature.id === featureId ? { ...feature, image_url: result.url } : feature),
      }));
      toast.success("Đã tải ảnh riêng của tính năng lên Cloudflare R2.");
    } catch (error: any) {
      toast.error(error?.message || "Upload ảnh thất bại.");
    } finally {
      setUploadingCloserLookFeature(null);
      input.value = "";
    }
  }

  function addCloserLookHotspot(event: React.MouseEvent<HTMLDivElement>) {
    if (!addingCloserLookHotspot || !closerLook.image_url) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((event.clientX - bounds.left) / bounds.width) * 100));
    const y = Math.min(100, Math.max(0, ((event.clientY - bounds.top) / bounds.height) * 100));
    const nextIndex = closerLook.features.length;
    const feature: CloserLookFeature = {
      id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `feature-${Date.now()}`,
      x,
      y,
      title: `Feature ${nextIndex + 1}`,
      description: "",
      image_url: "",
      sort_order: nextIndex,
    };
    setCloserLook((current) => ({ ...current, features: [...current.features, feature] }));
    setActiveCloserLookFeature(nextIndex);
    setAddingCloserLookHotspot(false);
  }

  function updateCloserLookFeature(index: number, field: "title" | "description" | "image_url", value: string) {
    setCloserLook((current) => ({
      ...current,
      features: current.features.map((feature, i) => i === index ? { ...feature, [field]: value } : feature),
    }));
  }

  function moveCloserLookFeature(index: number, direction: -1 | 1) {
    setCloserLook((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.features.length) return current;
      const features = [...current.features];
      [features[index], features[target]] = [features[target], features[index]];
      return { ...current, features: features.map((feature, i) => ({ ...feature, sort_order: i })) };
    });
    setActiveCloserLookFeature((current) => Math.max(0, Math.min(closerLook.features.length - 1, current + direction)));
  }

  function removeCloserLookFeature(index: number) {
    setCloserLook((current) => ({
      ...current,
      features: current.features.filter((_, i) => i !== index).map((feature, i) => ({ ...feature, sort_order: i })),
    }));
    setActiveCloserLookFeature((current) => Math.max(0, Math.min(closerLook.features.length - 2, current)));
  }

  // Included in the Box: stored as JSONB on public.products.included_in_box.
  const [includedItems, setIncludedItems] = useState<IncludedBoxItem[]>(() => {
    const saved = product.included_in_box;
    if (!Array.isArray(saved)) return [];
    return saved.map((item: any) => ({
      name: typeof item?.name === "string" ? item.name : "",
      quantity: Math.max(1, Number(item?.quantity) || 1),
      image_url: typeof item?.image_url === "string" ? item.image_url : "",
    }));
  });
  const [uploadingIncludedIndex, setUploadingIncludedIndex] = useState<number | null>(null);

  function addIncludedItem() {
    setIncludedItems((items) => [...items, { name: "", quantity: 1, image_url: "" }]);
  }

  function updateIncludedItem(index: number, field: keyof IncludedBoxItem, value: string | number) {
    setIncludedItems((items) =>
      items.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item)
    );
  }

  function removeIncludedItem(index: number) {
    setIncludedItems((items) => items.filter((_, itemIndex) => itemIndex !== index));
  }

  async function uploadIncludedImage(index: number, e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Vui lòng chọn file hình ảnh.");
      input.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Ảnh không được vượt quá 10MB.");
      input.value = "";
      return;
    }

    try {
      setUploadingIncludedIndex(index);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("productId", product.id);
      const response = await fetch("/api/upload-r2", { method: "POST", body: formData });
      const result = await response.json();

      if (!response.ok || !result.success || !result.url) {
        throw new Error(result.error || result.detail || "Upload ảnh lên Cloudflare R2 thất bại.");
      }

      updateIncludedItem(index, "image_url", result.url);
      toast.success("Đã tải ảnh phụ kiện lên Cloudflare R2.");
    } catch (error: any) {
      toast.error(error?.message || "Upload ảnh thất bại.");
    } finally {
      setUploadingIncludedIndex(null);
      input.value = "";
    }
  }

useEffect(() => {
  
  loadCategories();
}, []);

async function uploadThumbnail(
  e: React.ChangeEvent<HTMLInputElement>
) {
  const input = e.currentTarget;
  const file = input.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    toast.error("Vui lòng chọn file hình ảnh.");
    input.value = "";
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    toast.error("Ảnh không được vượt quá 10MB.");
    input.value = "";
    return;
  }

  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("productId", product.id);

    const response = await fetch("/api/upload-r2", {
      method: "POST",
      body: formData,
    });

    const result = await response.json();

    if (!response.ok || !result.success || !result.url) {
      throw new Error(
        result.error ||
          result.detail ||
          "Upload ảnh lên Cloudflare R2 thất bại."
      );
    }

    setImageUrl(result.url);
    toast.success("Đã tải ảnh lên Cloudflare R2.");
  } catch (error: any) {
    toast.error(
      error?.message || "Upload ảnh thất bại."
    );
  } finally {
    input.value = "";
  }
}

async function loadCategories() {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("name");

  if (error) {
    toast.error(error.message);
    return;
  }

  setCategories(data ?? []);
}

useEffect(() => {
  if (!categories.length) return;

  const selected = categories.find(
    (item) => item.id === categoryId
  );

  if (!selected) {
    setParentCategoryId("");
    return;
  }

  setParentCategoryId(
    selected.parent_id || selected.id
  );
}, [categories, categoryId]);

const parentCategories = useMemo(
  () =>
    [...categories].sort((a, b) =>
      a.name.localeCompare(b.name)
    ),
  [categories]
);

const childCategories = useMemo(
  () =>
    categories
      .filter((item) => item.parent_id === parentCategoryId)
      .sort((a, b) => a.name.localeCompare(b.name)),
  [categories, parentCategoryId]
);

function openCreateCategory(mode: "parent" | "child") {
  setCategoryModalMode(mode);
  setNewCategoryName("");
  setCategoryModalOpen(true);
}

async function createCategory() {
  const name = newCategoryName.trim();

  if (!name) {
    toast.error("Vui lòng nhập tên danh mục.");
    return;
  }

  if (categoryModalMode === "child" && !parentCategoryId) {
    toast.error("Hãy chọn danh mục cha trước.");
    return;
  }

  try {
    setCreatingCategory(true);

    let duplicateQuery = supabase
      .from("categories")
      .select("id,name,parent_id")
      .eq("name", name);

    duplicateQuery =
      categoryModalMode === "child"
        ? duplicateQuery.eq("parent_id", parentCategoryId)
        : duplicateQuery.is("parent_id", null);

    const { data: duplicate, error: duplicateError } =
      await duplicateQuery.maybeSingle();

    if (duplicateError) throw duplicateError;

    if (duplicate) {
      toast.error("Danh mục này đã tồn tại.");
      return;
    }

    const slug = createSlug(name);

    const { data: sameSlug, error: slugError } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (slugError) throw slugError;

    if (sameSlug) {
      toast.error("Slug đã tồn tại. Hãy dùng tên khác.");
      return;
    }

    const { data: created, error } = await supabase
      .from("categories")
      .insert({
        name,
        slug,
        parent_id:
          categoryModalMode === "child"
            ? parentCategoryId
            : null,
      })
      .select("*")
      .single();

    if (error) throw error;

    setCategories((current) =>
      [...current, created].sort((a, b) =>
        a.name.localeCompare(b.name)
      )
    );

    if (categoryModalMode === "child") {
      setCategoryId(created.id);
    } else {
      setParentCategoryId(created.id);
      setCategoryId("");
    }

    setCategoryModalOpen(false);
    setNewCategoryName("");

    toast.success(
      categoryModalMode === "child"
        ? `Đã tạo danh mục con "${name}".`
        : `Đã tạo danh mục chính "${name}".`
    );
  } catch (error: any) {
    toast.error(
      error?.message || "Không thể tạo danh mục."
    );
  } finally {
    setCreatingCategory(false);
  }
}

async function deleteCategory(categoryIdToDelete: string) {
  const category = categories.find(
    (item) => item.id === categoryIdToDelete
  );

  if (!category) return;

  const confirmed = window.confirm(
    `Bạn có chắc muốn xóa danh mục "${category.name}"?`
  );

  if (!confirmed) return;

  try {
    setDeletingCategoryId(categoryIdToDelete);

    const { count: childCount, error: childError } = await supabase
      .from("categories")
      .select("id", { count: "exact", head: true })
      .eq("parent_id", categoryIdToDelete);

    if (childError) throw childError;

    if ((childCount ?? 0) > 0) {
      toast.error(
        `Không thể xóa "${category.name}" vì danh mục này vẫn còn danh mục con.`
      );
      return;
    }

    const { count: productCount, error: productError } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("category_id", categoryIdToDelete);

    if (productError) throw productError;

    if ((productCount ?? 0) > 0) {
      toast.error(
        `Không thể xóa "${category.name}" vì đang có ${productCount} sản phẩm sử dụng danh mục này. Hãy chuyển sản phẩm sang danh mục khác trước.`
      );
      return;
    }

    const { error: deleteError } = await supabase
      .from("categories")
      .delete()
      .eq("id", categoryIdToDelete);

    if (deleteError) throw deleteError;

    setCategories((current) =>
      current.filter((item) => item.id !== categoryIdToDelete)
    );

    if (parentCategoryId === categoryIdToDelete) {
      setParentCategoryId("");
      setCategoryId("");
    }

    if (categoryId === categoryIdToDelete) {
      setCategoryId("");
    }

    toast.success(`Đã xóa danh mục "${category.name}".`);
  } catch (error: any) {
    toast.error(error?.message || "Không thể xóa danh mục.");
  } finally {
    setDeletingCategoryId(null);
  }
}

function createSlug(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function previewProduct() {
  window.open(
    `/products/${product.slug}`,
    "_blank"
  );
}
  
async function save() {
  try {
    if (!name.trim()) {
      toast.error("Vui lòng nhập tên sản phẩm.");
      return;
    }

    if (!categoryId) {
      toast.error("Vui lòng chọn danh mục con cho sản phẩm.");
      return;
    }

    const selectedCategory = categories.find(
      (item) => item.id === categoryId
    );

    if (!selectedCategory?.parent_id) {
      toast.error("Sản phẩm phải được gán vào danh mục con.");
      return;
    }

    setLoading(true);

    const payload = {
      included_in_box: includedItems
        .map((item) => ({
          name: item.name.trim(),
          quantity: Math.max(1, Number(item.quantity) || 1),
          image_url: item.image_url.trim(),
        }))
        .filter((item) => item.name),
      featured,
      best_seller: bestSeller,
      top_seller: topSeller,
      name: name.trim(),
      slug: createSlug(name),
      image_url: imageUrl,
      mobile_gallery: mobileGalleryImages,
      take_a_closer_look: closerLook.image_url.trim()
        ? {
            image_url: closerLook.image_url.trim(),
            features: closerLook.features
              .map((feature, index) => ({
                id: feature.id,
                x: Math.round(feature.x * 100) / 100,
                y: Math.round(feature.y * 100) / 100,
                title: feature.title.trim(),
                description: feature.description.trim(),
                image_url: feature.image_url.trim(),
                sort_order: index,
              }))
              .filter((feature) => feature.title || feature.description),
          }
        : {},
      brand_story_images: { images: brandStoryImages },
      brand_story_headline: brandStoryHeadline.trim(),
      brand_story_description: brandStoryDescription.trim(),
      brand_story_button_text: brandStoryButtonText.trim(),
      brand_story_button_url: brandStoryButtonUrl.trim(),
      performance_content: {
        eyebrow: performanceContent.eyebrow.trim() || "Performance",
        headline: performanceContent.headline.trim(),
        description: performanceContent.description.trim(),
        items: performanceContent.items
          .map((item, index) => ({
            id: item.id,
            eyebrow: item.eyebrow.trim(),
            headline: item.headline.trim(),
            description: item.description.trim(),
            image_url: item.image_url.trim(),
            sort_order: index,
          }))
          .filter((item) => item.headline || item.description || item.image_url),
      },
      short_description: shortDescription,
      plug_type: plugTypes.length ? plugTypes.join(",") : null,
      compare_at_price: comparePrice,
      description,
      seo_title: seoTitle,
      seo_description: seoDescription,
      seo_keywords: seoKeywords,
      category_id: categoryId,
      price,
      stock,
    };

    let savedProductId = product?.id || "";

    if (savedProductId) {
      const { error } = await supabase
        .from("products")
        .update(payload)
        .eq("id", savedProductId);

      if (error) throw error;
      toast.success("Đã cập nhật sản phẩm.");
    } else {
      const { data, error } = await supabase
        .from("products")
        .insert(payload)
        .select("id")
        .single();

      if (error) throw error;
      if (!data?.id) {
        throw new Error("Không lấy được ID sản phẩm vừa tạo.");
      }

      savedProductId = data.id;
      toast.success("Đã tạo sản phẩm mới.");
    }

    onSaved(savedProductId);
  } catch (err: any) {
    toast.error(err?.message || "Không thể lưu sản phẩm.");
  } finally {
    setLoading(false);
  }
}

  
  return (
    <div className="space-y-5">
      {/* PRODUCT EDITOR — compact premium sticky toolbar */}
      <div className="sticky top-3 z-20 flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white px-4 py-4 shadow-[0_8px_28px_rgba(15,23,42,0.06)] sm:px-5 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-1">
            <img
              src={imageUrl || "/placeholder.svg"}
              className="h-full w-full rounded-lg object-cover"
              alt={name || "Sản phẩm"}
            />
          </div>
          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              INFIBETTER / PRODUCT
            </p>
            <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              {name || "Sản phẩm mới"}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-slate-700">{formatUSD(price)}</span>
              <span aria-hidden="true" className="text-slate-300">•</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-neutral-500" />
                Tồn kho: {stock}
              </span>
            </div>
          </div>
        </div>

        <div className="flex w-full items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-1.5 md:w-auto md:shrink-0">
          <button
            type="button"
            onClick={previewProduct}
            title="Xem sản phẩm"
            aria-label="Xem sản phẩm"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white p-0 text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
          >
            <ExternalLink size={16} strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              collapse?.();
            }}
            title="Thu gọn"
            aria-label="Thu gọn"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white p-0 text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
          >
            <ChevronUp size={16} strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={save}
            disabled={loading}
            title={loading ? "Đang lưu..." : "Lưu thay đổi"}
            aria-label={loading ? "Đang lưu..." : "Lưu thay đổi"}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neutral-900 p-0 text-white shadow-sm transition hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-600 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save size={16} strokeWidth={1.9} />
          </button>
        </div>
      </div>

      {/* THÔNG TIN CƠ BẢN */}
      
      <section className="rounded-2xl border border-[#E5E5E5] bg-white p-4 shadow-sm">
  {/* HEADER */}
  <div className="mb-3 flex items-center justify-between border-b border-[#E5E5E5] pb-3">
    <div>
      <h2 className="text-base font-bold tracking-tight text-[#222]">
        Thông tin sản phẩm
      </h2>

      <p className="mt-0.5 text-[11px] text-neutral-500">
        Tên, slug, ảnh đại diện, danh mục và nội dung hiển thị.
      </p>
    </div>
  </div>

  <div className="grid gap-3 lg:grid-cols-2">

    {/* TÊN */}
    <div className="lg:col-span-2">
      <label className="mb-1 block text-xs font-semibold text-[#222]">
        Tên sản phẩm <span className="text-red-500">*</span>
      </label>

      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Ví dụ: Đèn bàn Flowerpot VP9"
        className="
          h-9
          w-full
          rounded-lg
          border border-[#E5E5E5]
          px-3
          text-xs
          outline-none
          transition
          focus:border-[#777777]
          focus:ring-2
          focus:ring-[#F5F5F5]
        "
      />
    </div>

    {/* SLUG */}
    <div>
      <label className="mb-1 block text-xs font-semibold text-[#222]">
        Slug
      </label>

      <div className="
        flex
        h-9
        items-center
        rounded-lg
        border
        border-[#E5E5E5]
        bg-[#F5F5F5]
        px-3
        text-[10px]
        text-neutral-500
      ">
        {createSlug(name)}
      </div>
    </div>

    {/* DANH MỤC */}
    <div className="lg:col-span-2">
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#222]">
            Danh mục sản phẩm
          </label>
          <p className="mt-0.5 text-[10px] text-neutral-500">
            Sản phẩm được lưu vào danh mục con; danh mục chính chỉ dùng để phân nhóm.
          </p>
        </div>

        <span className="shrink-0 text-[10px] font-medium text-neutral-700">
          {categoryId ? "Category đã chọn" : "Chưa chọn"}
        </span>
      </div>

      <div className="grid gap-2 md:grid-cols-2">
        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label className="text-[11px] font-semibold text-neutral-700">
              Danh mục cha
            </label>

            <div className="flex items-center gap-2">
              {parentCategoryId && (
                <button
                  type="button"
                  disabled={deletingCategoryId === parentCategoryId}
                  onClick={() => deleteCategory(parentCategoryId)}
                  className="text-[10px] font-semibold text-red-600 hover:underline disabled:opacity-50"
                >
                  {deletingCategoryId === parentCategoryId ? "Đang xóa..." : "Xóa"}
                </button>
              )}

              <button
                type="button"
                onClick={() => openCreateCategory("parent")}
                className="text-[10px] font-semibold text-[#252525] hover:underline"
              >
                + Thêm danh mục
              </button>
            </div>
          </div>

          <select
            value={parentCategoryId}
            onChange={(e) => {
              setParentCategoryId(e.target.value);
              setCategoryId("");
            }}
            className="h-9 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-xs outline-none focus:border-[#777777] focus:ring-2 focus:ring-[#F5F5F5]"
          >
            <option value="">Chọn danh mục cha</option>
            {parentCategories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label className="text-[11px] font-semibold text-neutral-700">
              Danh mục con <span className="text-red-500">*</span>
            </label>

            <div className="flex items-center gap-2">
              {categoryId && (
                <button
                  type="button"
                  disabled={deletingCategoryId === categoryId}
                  onClick={() => deleteCategory(categoryId)}
                  className="text-[10px] font-semibold text-red-600 hover:underline disabled:opacity-50"
                >
                  {deletingCategoryId === categoryId ? "Đang xóa..." : "Xóa"}
                </button>
              )}

              <button
                type="button"
                disabled={!parentCategoryId}
                onClick={() => openCreateCategory("child")}
                className="text-[10px] font-semibold text-[#252525] hover:underline disabled:cursor-not-allowed disabled:text-neutral-300"
              >
                + Thêm danh mục con
              </button>
            </div>
          </div>

          <select
            value={
              childCategories.some(
                (item) => item.id === categoryId
              )
                ? categoryId
                : ""
            }
            onChange={(e) => setCategoryId(e.target.value)}
            disabled={!parentCategoryId}
            className="h-9 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-xs outline-none disabled:cursor-not-allowed disabled:bg-[#F5F5F5] focus:border-[#777777] focus:ring-2 focus:ring-[#F5F5F5]"
          >
            <option value="">
              {parentCategoryId
                ? "Chọn danh mục con"
                : "Chọn danh mục cha trước"}
            </option>

            {childCategories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-2 rounded-lg border border-[#E5E5E5] bg-[#F5F5F5] px-3 py-2">
        <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
          Product category path
        </p>

        <p className="mt-1 text-[11px] text-neutral-700">
          {parentCategoryId
            ? parentCategories.find(
                (item) => item.id === parentCategoryId
              )?.name
            : "Chưa chọn danh mục cha"}

          <span className="mx-1.5 text-neutral-300">/</span>

          <span
            className={
              categoryId
                ? "font-semibold text-neutral-900"
                : "text-neutral-400"
            }
          >
            {categoryId
              ? childCategories.find(
                  (item) => item.id === categoryId
                )?.name
              : "Chưa chọn danh mục con"}
          </span>
        </p>
      </div>
    </div>

    {/* ẢNH ĐẠI DIỆN */}
    <div className="lg:col-span-2">
      <div className="
        flex
        items-center
        gap-3
        rounded-lg
        border border-dashed
        border-[#E5E5E5]
        bg-[#FFFFFF]
        px-3
        py-2
      ">
        <img
          src={imageUrl || "/placeholder.svg"}
          className="
            h-12
            w-12
            shrink-0
            rounded-lg
            border
            object-cover
          "
          alt={name || "Ảnh đại diện"}
        />

        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#2D2D2D]">
            Ảnh đại diện
          </p>

          <p className="mt-0.5 text-[10px] text-neutral-400">
            Chọn ảnh từ <strong>Thư viện ảnh</strong> →{" "}
            <strong>Đặt làm ảnh đại diện</strong>.
          </p>
        </div>
      </div>
    </div>

    {/* HIỂN THỊ WEBSITE */}
    {/* COMPATIBLE PLUG TYPES */}
    <div className="lg:col-span-2">
      <div className="mb-2">
        <label className="text-xs font-semibold text-[#222]">
          Compatible Plug Types
        </label>
        <p className="mt-0.5 text-[10px] text-neutral-400">
          Select all compatible plug types for this product.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {["US", "EU", "UK", "AU"].map((type) => {
          const selected = plugTypes.includes(type);

          return (
            <label
              key={type}
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-3 text-xs font-semibold transition ${
                selected
                  ? "border-[#777777] bg-[#F5F5F5] text-[#777777]"
                  : "border-[#E5E5E5] bg-white text-[#444] hover:border-[#777777]"
              }`}
            >
              <input
                type="checkbox"
                checked={selected}
                onChange={(e) => {
                  setPlugTypes((prev) =>
                    e.target.checked
                      ? [...prev, type]
                      : prev.filter((item) => item !== type)
                  );
                }}
                className="accent-[#777777]"
              />
              {type} Plug
            </label>
          );
        })}
      </div>
    </div>

    <div className="lg:col-span-2">
      <div className="mb-1.5 flex items-center justify-between">
        <p className="text-xs font-semibold text-[#222]">
          Hiển thị Website
        </p>

        <span className="text-[10px] text-neutral-400">
          Trạng thái hiển thị
        </span>
      </div>

      <div className="grid gap-2 md:grid-cols-3">

        {/* NEW */}
        <label className="
          flex
          h-12
          cursor-pointer
          items-center
          justify-between
          rounded-lg
          border
          border-neutral-200
          bg-white
          px-3
          transition
          hover:bg-neutral-50
        ">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-neutral-800">
              Sản phẩm mới
            </p>

            <p className="text-[9px] text-neutral-400">
              New Arrival
            </p>
          </div>

          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="h-4 w-4 shrink-0 rounded accent-[#777777]"
          />
        </label>

        {/* BEST SELLER */}
        <label className="
          flex
          h-12
          cursor-pointer
          items-center
          justify-between
          rounded-lg
          border
          border-neutral-200
          bg-white
          px-3
          transition
          hover:bg-neutral-50
        ">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-neutral-800">
              Được yêu thích
            </p>

            <p className="text-[9px] text-neutral-400">
              Best Seller
            </p>
          </div>

          <input
            type="checkbox"
            checked={bestSeller}
            onChange={(e) => setBestSeller(e.target.checked)}
            className="h-4 w-4 shrink-0 rounded accent-[#777777]"
          />
        </label>

        {/* TOP SELLER */}
        <label className="
          flex
          h-12
          cursor-pointer
          items-center
          justify-between
          rounded-lg
          border
          border-neutral-200
          bg-white
          px-3
          transition
          hover:bg-neutral-50
        ">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-neutral-800">
              Top bán chạy
            </p>

            <p className="text-[9px] text-neutral-400">
              Top Seller
            </p>
          </div>

          <input
            type="checkbox"
            checked={topSeller}
            onChange={(e) => setTopSeller(e.target.checked)}
            className="h-4 w-4 shrink-0 rounded accent-[#777777]"
          />
        </label>

      </div>
    </div>

    {/* MÔ TẢ NGẮN */}
    <div className="lg:col-span-2">
      <div className="mb-1 flex items-center justify-between">
        <label className="text-xs font-semibold text-[#222]">
          Mô tả ngắn
        </label>

        <span className="text-[10px] text-neutral-400">
          {Math.min(shortDescription.length, 180)}/180
        </span>
      </div>

      <textarea
        rows={2}
        value={shortDescription.slice(0, 180)}
        onChange={(e) =>
          setShortDescription(e.target.value.slice(0, 180))
        }
        maxLength={180}
        placeholder="Hiển thị dưới giá sản phẩm..."
        className="
          h-16
          w-full
          resize-none
          rounded-lg
          border border-[#E5E5E5]
          px-3
          py-2
          text-xs
          outline-none
          transition
          focus:border-[#777777]
          focus:ring-2
          focus:ring-[#F5F5F5]
        "
      />

      <p className="mt-0.5 text-[10px] text-neutral-400">
        Hiển thị dưới tên sản phẩm.
      </p>
    </div>

    {/* NỘI DUNG SẢN PHẨM */}
    <div className="lg:col-span-2">
      <div className="mb-1.5 flex items-center justify-between">
        <label className="text-xs font-semibold text-[#222]">
          Nội dung sản phẩm
        </label>

        <span className="text-[10px] text-neutral-400">
          Mô tả chi tiết
        </span>
      </div>

      <div className="w-full min-w-0 overflow-hidden rounded-lg border border-neutral-200 bg-white">
        <ProductEditorRichText
          value={description}
          onChange={setDescription}
        />
      </div>
    </div>

  </div>
</section>

      {/* INCLUDED IN THE BOX */}
      <section className="rounded-2xl border border-[#E5E5E5] bg-white p-4 shadow-sm md:p-5">
        <div className="mb-4 flex flex-col gap-3 border-b border-[#E5E5E5] pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[#222]">Included in the Box</h2>
            <p className="mt-0.5 text-[11px] text-neutral-500">
              Quản lý phụ kiện và số lượng đi kèm sản phẩm.
            </p>
          </div>
          <button
            type="button"
            onClick={addIncludedItem}
            className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-[#252525] px-4 text-xs font-semibold text-white transition hover:bg-[#444444]"
          >
            + Thêm phụ kiện
          </button>
        </div>

        {includedItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E5E5] bg-[#F5F5F5] px-4 py-8 text-center">
            <p className="text-sm font-semibold text-neutral-700">Chưa có phụ kiện nào</p>
            <p className="mt-1 text-xs text-neutral-400">Thêm các thành phần được đóng gói cùng sản phẩm.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {includedItems.map((item, index) => (
              <div key={`included-item-${index}`} className="grid gap-3 rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] p-3 sm:grid-cols-[76px_minmax(0,1fr)_100px_auto]">
                <div className="flex flex-col gap-2">
                  <div className="h-[76px] w-[76px] overflow-hidden rounded-lg border border-[#E5E5E5] bg-white">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name || `Included item ${index + 1}`} className="h-full w-full object-contain p-1" />
                    ) : (
                      <div className="flex h-full items-center justify-center px-2 text-center text-[10px] text-neutral-400">No image</div>
                    )}
                  </div>
                  <label className="cursor-pointer text-center text-[10px] font-semibold text-[#252525] hover:underline">
                    {uploadingIncludedIndex === index ? "Uploading..." : "Upload ảnh"}
                    <input type="file" accept="image/*" disabled={uploadingIncludedIndex !== null} onChange={(e) => uploadIncludedImage(index, e)} className="hidden" />
                  </label>
                </div>

                <div className="min-w-0">
                  <label className="mb-1 block text-[11px] font-semibold text-neutral-700">Tên phụ kiện</label>
                  <input
                    value={item.name}
                    onChange={(e) => updateIncludedItem(index, "name", e.target.value)}
                    placeholder="Ví dụ: USB-C Charging Cable"
                    className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-xs outline-none focus:border-[#777777] focus:ring-2 focus:ring-[#F5F5F5]"
                  />
                  <label className="mb-1 mt-2 block text-[11px] font-semibold text-neutral-700">Image URL (có thể dán link ảnh)</label>
                  <input
                    value={item.image_url}
                    onChange={(e) => updateIncludedItem(index, "image_url", e.target.value)}
                    placeholder="https://..."
                    className="h-9 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-xs outline-none focus:border-[#777777] focus:ring-2 focus:ring-[#F5F5F5]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-neutral-700">Số lượng</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={item.quantity}
                    onChange={(e) => updateIncludedItem(index, "quantity", Math.max(1, Number(e.target.value) || 1))}
                    className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-xs outline-none focus:border-[#777777] focus:ring-2 focus:ring-[#F5F5F5]"
                  />
                </div>

                <div className="flex items-start justify-end sm:justify-center">
                  <button type="button" onClick={() => removeIncludedItem(index)} className="h-9 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50">
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="mt-3 text-[10px] text-neutral-400">
          Dữ liệu được lưu vào products.included_in_box khi nhấn Lưu sản phẩm.
        </p>
      </section>

      {/* MÀU SẮC / BIẾN THỂ */}
      {product.id && (
        <section className="relative w-full min-w-0">
          {colorsCollapsed ? (
            <div className="flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-sm">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#252525]">Màu sắc & biến thể</h3>
                <p className="mt-0.5 text-[11px] text-[#888888]">Quản lý màu sắc, chất liệu, ảnh, SKU, giá và tồn kho</p>
              </div>
              <button
                type="button"
                onClick={() => setColorsCollapsed(false)}
                aria-expanded={false}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[11px] font-semibold text-[#555555] shadow-sm transition hover:bg-[#F5F5F5]"
              >
                Mở rộng <ChevronDown size={14} />
              </button>
            </div>
          ) : (
            <>
              <ProductColors
                productId={product.id}
                onSaved={() => setColorVersion((v) => v + 1)}
                onToggleCollapse={() => setColorsCollapsed(true)}
              />
            </>
          )}
        </section>
      )}

      {/* TAKE A CLOSER LOOK */}
      <section className="rounded-2xl border border-[#E5E5E5] bg-white p-4 shadow-sm md:p-5">
        <div className="mb-4 flex flex-col gap-3 border-b border-[#E5E5E5] pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[#222]">Take a Closer Look</h2>
            <p className="mt-0.5 text-[11px] text-neutral-500">Upload một ảnh chi tiết, sau đó bật chế độ thêm điểm và chạm lên ảnh để đặt hotspot.</p>
          </div>
          <label className={`inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#252525] px-3.5 text-xs font-semibold text-white transition hover:bg-[#444] ${uploadingCloserLookImage ? "pointer-events-none opacity-60" : ""}`}>
            <ImagePlus size={15} /> {uploadingCloserLookImage ? "Đang tải ảnh..." : closerLook.image_url ? "Thay ảnh chi tiết" : "Upload ảnh chi tiết"}
            <input type="file" accept="image/*" disabled={uploadingCloserLookImage || !product?.id} onChange={uploadCloserLookImage} className="hidden" />
          </label>
        </div>

        {!product?.id && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Hãy lưu sản phẩm trước khi upload ảnh và tạo hotspot.</p>}

        {closerLook.image_url ? (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]">
            <div className="min-w-0">
              <div
                onClick={addCloserLookHotspot}
                className={`relative mx-auto w-full max-w-[620px] overflow-hidden rounded-xl border border-neutral-200 bg-[#F5F5F5] ${addingCloserLookHotspot ? "cursor-crosshair ring-2 ring-neutral-900 ring-offset-2" : ""}`}
              >
                <img src={closerLook.image_url} alt="Take a Closer Look preview" className="block h-auto max-h-[680px] w-full object-contain" />
                {closerLook.features.map((feature, index) => (
                  <button
                    key={feature.id}
                    type="button"
                    onClick={(event) => { event.stopPropagation(); setActiveCloserLookFeature(index); setAddingCloserLookHotspot(false); }}
                    style={{ left: `${feature.x}%`, top: `${feature.y}%` }}
                    className={`absolute grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white text-xs font-bold text-white shadow-lg transition ${activeCloserLookFeature === index ? "bg-[#111] ring-4 ring-black/20" : "bg-neutral-500"}`}
                    aria-label={`Chọn hotspot ${index + 1}`}
                  >{index + 1}</button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setAddingCloserLookHotspot((value) => !value)} className={`h-9 rounded-lg px-3 text-xs font-semibold transition ${addingCloserLookHotspot ? "bg-neutral-700 text-white" : "bg-neutral-900 text-white hover:bg-neutral-700"}`}>
                  {addingCloserLookHotspot ? "Đang chọn vị trí — chạm lên ảnh" : "+ Thêm hotspot"}
                </button>
                <button type="button" onClick={() => setCloserLook((current) => ({ ...current, image_url: "", features: [] }))} className="h-9 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-600 hover:bg-red-50">Xóa ảnh & hotspot</button>
              </div>
              <p className="mt-2 text-[10px] leading-5 text-neutral-400">Tọa độ được lưu theo phần trăm ảnh, vì vậy vị trí hotspot tự co giãn theo kích thước màn hình.</p>
            </div>

            <div className="min-w-0 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-neutral-900">Feature hotspots ({closerLook.features.length})</h3>
                <span className="text-[10px] text-neutral-400">Thứ tự hiển thị</span>
              </div>
              {closerLook.features.length === 0 ? (
                <div className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50 px-4 py-8 text-center text-xs text-neutral-500">Chưa có hotspot. Chọn “Thêm hotspot” rồi chạm lên ảnh.</div>
              ) : closerLook.features.map((feature, index) => (
                <div key={feature.id} className={`rounded-xl border p-3 ${activeCloserLookFeature === index ? "border-neutral-800 bg-neutral-50" : "border-neutral-200 bg-white"}`}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <button type="button" onClick={() => setActiveCloserLookFeature(index)} className="text-xs font-bold text-neutral-800">{`Hotspot ${index + 1}`}</button>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveCloserLookFeature(index, -1)} disabled={index === 0} className="h-7 w-7 rounded-md border border-neutral-200 text-xs disabled:opacity-30" title="Di chuyển lên">↑</button>
                      <button type="button" onClick={() => moveCloserLookFeature(index, 1)} disabled={index === closerLook.features.length - 1} className="h-7 w-7 rounded-md border border-neutral-200 text-xs disabled:opacity-30" title="Di chuyển xuống">↓</button>
                      <button type="button" onClick={() => removeCloserLookFeature(index)} className="h-7 rounded-md border border-red-200 px-2 text-[10px] font-semibold text-red-600">Xóa</button>
                    </div>
                  </div>
                  <label className="mb-1 block text-[10px] font-semibold text-neutral-600">Tiêu đề</label>
                  <input value={feature.title} onFocus={() => setActiveCloserLookFeature(index)} onChange={(e) => updateCloserLookFeature(index, "title", e.target.value)} placeholder="Ví dụ: 105W Fast Charging" className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-xs outline-none focus:border-neutral-500" />
                  <label className="mb-1 mt-2 block text-[10px] font-semibold text-neutral-600">Mô tả</label>
                  <textarea value={feature.description} onFocus={() => setActiveCloserLookFeature(index)} onChange={(e) => updateCloserLookFeature(index, "description", e.target.value)} rows={3} placeholder="Mô tả tính năng này..." className="w-full resize-y rounded-lg border border-neutral-200 px-3 py-2 text-xs leading-5 outline-none focus:border-neutral-500" />
                  <div className="mt-3">
                    <label className="mb-1 block text-[10px] font-semibold text-neutral-600">Ảnh riêng của tính năng</label>
                    {feature.image_url ? (
                      <div className="flex items-center gap-3 rounded-lg border border-neutral-200 p-2">
                        <img src={feature.image_url} alt={feature.title || "Feature"} className="h-16 w-20 rounded-md bg-neutral-50 object-contain" />
                        <label className="cursor-pointer rounded-md bg-neutral-900 px-3 py-2 text-[10px] font-semibold text-white">
                          {uploadingCloserLookFeature === feature.id ? "Đang tải..." : "Thay ảnh"}
                          <input type="file" accept="image/*" disabled={uploadingCloserLookFeature === feature.id} onChange={(event) => uploadCloserLookFeatureImage(index, event)} className="hidden" />
                        </label>
                        <button type="button" onClick={() => updateCloserLookFeature(index, "image_url", "")} className="rounded-md border border-red-200 px-3 py-2 text-[10px] font-semibold text-red-600">Xóa ảnh</button>
                      </div>
                    ) : (
                      <label className={`flex h-20 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-300 bg-neutral-50 text-[10px] font-semibold text-neutral-600 hover:bg-neutral-100 ${uploadingCloserLookFeature === feature.id ? "pointer-events-none opacity-60" : ""}`}>
                        <ImagePlus size={15} /> {uploadingCloserLookFeature === feature.id ? "Đang tải..." : "Upload ảnh riêng"}
                        <input type="file" accept="image/*" disabled={uploadingCloserLookFeature === feature.id} onChange={(event) => uploadCloserLookFeatureImage(index, event)} className="hidden" />
                      </label>
                    )}
                  </div>
                  <p className="mt-1 text-[9px] text-neutral-400">Vị trí: {feature.x.toFixed(1)}% ngang · {feature.y.toFixed(1)}% dọc</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#E5E5E5] bg-[#F5F5F5] px-4 py-9 text-center">
            <ImagePlus className="mx-auto mb-2 text-neutral-400" size={25} />
            <p className="text-sm font-semibold text-neutral-700">Chưa có ảnh chi tiết</p>
            <p className="mt-1 text-xs text-neutral-400">Upload ảnh sản phẩm lên Cloudflare R2 để bắt đầu thêm hotspot.</p>
          </div>
        )}
        <p className="mt-3 text-[10px] text-neutral-400">Ảnh lưu trên Cloudflare R2; URL, tiêu đề, mô tả và tọa độ lưu trong products.take_a_closer_look. Nhấn Lưu sản phẩm để áp dụng thay đổi.</p>
      </section>

      {/* BRAND STORY — independent images and editable HTML copy. */}
      <section className="w-full min-w-0 rounded-xl border border-[#E5E5E5] bg-white p-4 shadow-sm md:p-5">
        <div className="mb-4 flex flex-col gap-3 border-b border-[#E5E5E5] pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-900"><ImagePlus size={19} /></div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#222]">Brand Story</h2>
              <p className="mt-0.5 text-[11px] text-neutral-500">Quản lý ảnh và nội dung chữ độc lập. Không dùng ảnh từ Mobile Gallery hoặc Lifestyle.</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <label className={`inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#252525] px-3.5 text-xs font-semibold text-white transition hover:bg-[#444] ${uploadingBrandStoryImages ? "pointer-events-none opacity-60" : ""}`}>
              <ImagePlus size={15} />{uploadingBrandStoryImages ? "Đang tải ảnh..." : "Thêm ảnh Brand Story"}
              <input type="file" accept="image/*" multiple disabled={uploadingBrandStoryImages} onChange={uploadBrandStoryImages} className="hidden" />
            </label>
            <button type="button" onClick={() => setBrandStoryCollapsed((value) => !value)} aria-expanded={!brandStoryCollapsed} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[11px] font-semibold text-[#555] shadow-sm transition hover:bg-[#F5F5F5]">
              {brandStoryCollapsed ? "Mở rộng" : "Thu gọn"}
              {brandStoryCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
          </div>
        </div>
        {!brandStoryCollapsed && (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-xs font-semibold text-neutral-700 md:col-span-2">Headline
                <input value={brandStoryHeadline} onChange={(e) => setBrandStoryHeadline(e.target.value)} placeholder="Power your everyday." className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-neutral-500" />
              </label>
              <label className="block text-xs font-semibold text-neutral-700 md:col-span-2">Description
                <textarea value={brandStoryDescription} onChange={(e) => setBrandStoryDescription(e.target.value)} rows={3} placeholder="Nhập đoạn giới thiệu Brand Story..." className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-neutral-500" />
              </label>
              <label className="block text-xs font-semibold text-neutral-700">Button text
                <input value={brandStoryButtonText} onChange={(e) => setBrandStoryButtonText(e.target.value)} placeholder="Watch the film" className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-neutral-500" />
              </label>
              <label className="block text-xs font-semibold text-neutral-700">Button URL
                <input value={brandStoryButtonUrl} onChange={(e) => setBrandStoryButtonUrl(e.target.value)} placeholder="#product-videos hoặc URL video" className="mt-1.5 w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-neutral-500" />
              </label>
            </div>
            {brandStoryImages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-8 text-center text-xs text-neutral-500">Chưa có ảnh Brand Story. Thêm ảnh riêng cho khu vực này.</div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {brandStoryImages.map((url, index) => (
                  <div key={`${url}-${index}`} className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
                    <div className="aspect-[4/5] bg-neutral-50"><img src={url} alt={`Brand Story ${index + 1}`} className="h-full w-full object-contain" /></div>
                    <div className="flex items-center justify-between gap-1 p-2">
                      <span className="text-[11px] font-medium text-neutral-600">Ảnh {index + 1}</span>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => moveBrandStoryImage(index, -1)} disabled={index === 0} title="Di chuyển lên" className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-neutral-200 text-neutral-600 disabled:opacity-30"><ArrowUp size={13} /></button>
                        <button type="button" onClick={() => moveBrandStoryImage(index, 1)} disabled={index === brandStoryImages.length - 1} title="Di chuyển xuống" className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-neutral-200 text-neutral-600 disabled:opacity-30"><ArrowDown size={13} /></button>
                        <button type="button" onClick={() => setBrandStoryImages((current) => current.filter((_, i) => i !== index))} title="Xóa ảnh" className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-red-200 text-red-600"><Trash2 size={13} /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[10px] text-neutral-400">Ảnh được upload lên Cloudflare R2; database chỉ lưu URL. Nhấn Lưu sản phẩm để lưu nội dung.</p>
          </div>
        )}
      </section>


      {/* PERFORMANCE — independent editorial content managed in Admin. */}
      <section className="rounded-2xl border border-[#E5E5E5] bg-white p-4 shadow-sm md:p-5">
        <div className="mb-4 flex flex-col gap-3 border-b border-[#E5E5E5] pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[#222]">Performance</h2>
            <p className="mt-0.5 text-[11px] text-neutral-500">Quản lý nội dung hiệu năng độc lập. Mỗi nội dung có ảnh riêng, tiêu đề và mô tả; không dùng ảnh Take a Closer Look hoặc Brand Story.</p>
          </div>
          <button type="button" onClick={addPerformanceItem} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#252525] px-3.5 text-xs font-semibold text-white hover:bg-[#444]">
            <ImagePlus size={15} /> + Thêm nội dung
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-[10px] font-semibold text-neutral-600">Section label</label>
            <input value={performanceContent.eyebrow} onChange={(event) => setPerformanceContent((current) => ({ ...current, eyebrow: event.target.value }))} placeholder="Performance" className="h-10 w-full rounded-lg border border-neutral-200 px-3 text-xs outline-none focus:border-neutral-500" />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-semibold text-neutral-600">Headline chính</label>
            <input value={performanceContent.headline} onChange={(event) => setPerformanceContent((current) => ({ ...current, headline: event.target.value }))} placeholder="Power through your day." className="h-10 w-full rounded-lg border border-neutral-200 px-3 text-xs outline-none focus:border-neutral-500" />
          </div>
        </div>
        <label className="mb-1 mt-3 block text-[10px] font-semibold text-neutral-600">Mô tả mở đầu</label>
        <textarea value={performanceContent.description} onChange={(event) => setPerformanceContent((current) => ({ ...current, description: event.target.value }))} rows={3} placeholder="Mô tả ngắn về hiệu năng và lợi ích chính của sản phẩm..." className="w-full resize-y rounded-lg border border-neutral-200 px-3 py-2 text-xs leading-5 outline-none focus:border-neutral-500" />

        <div className="mt-4 space-y-3">
          {performanceContent.items.map((item, index) => (
            <div key={item.id} className="rounded-xl border border-neutral-200 p-3">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-neutral-900">Performance content {index + 1}</h3>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => movePerformanceItem(index, -1)} disabled={index === 0} className="h-7 w-7 rounded-md border border-neutral-200 text-xs disabled:opacity-30" title="Di chuyển lên">↑</button>
                  <button type="button" onClick={() => movePerformanceItem(index, 1)} disabled={index === performanceContent.items.length - 1} className="h-7 w-7 rounded-md border border-neutral-200 text-xs disabled:opacity-30" title="Di chuyển xuống">↓</button>
                  <button type="button" onClick={() => setPerformanceContent((current) => ({ ...current, items: current.items.filter((entry) => entry.id !== item.id) }))} className="h-7 rounded-md border border-red-200 px-2 text-[10px] font-semibold text-red-600">Xóa</button>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
                <div className="space-y-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold text-neutral-600">Eyebrow (không bắt buộc)</label>
                    <input value={item.eyebrow} onChange={(event) => updatePerformanceItem(index, "eyebrow", event.target.value)} placeholder="Fast charging" className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-xs outline-none focus:border-neutral-500" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold text-neutral-600">Tiêu đề</label>
                    <input value={item.headline} onChange={(event) => updatePerformanceItem(index, "headline", event.target.value)} placeholder="Fast power. Less waiting." className="h-9 w-full rounded-lg border border-neutral-200 px-3 text-xs outline-none focus:border-neutral-500" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold text-neutral-600">Mô tả</label>
                    <textarea value={item.description} onChange={(event) => updatePerformanceItem(index, "description", event.target.value)} rows={3} placeholder="Mô tả lợi ích và thông số của tính năng..." className="w-full resize-y rounded-lg border border-neutral-200 px-3 py-2 text-xs leading-5 outline-none focus:border-neutral-500" />
                  </div>
                </div>
                <div>
                  {item.image_url ? (
                    <div className="overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50">
                      <img src={item.image_url} alt={item.headline || "Performance"} className="h-40 w-full object-contain" />
                      <div className="flex gap-2 p-2">
                        <label className="flex-1 cursor-pointer rounded-md bg-neutral-900 px-2 py-2 text-center text-[10px] font-semibold text-white">
                          {uploadingPerformanceItem === item.id ? "Đang tải..." : "Thay ảnh"}
                          <input type="file" accept="image/*" disabled={uploadingPerformanceItem === item.id} onChange={(event) => uploadPerformanceImage(index, event)} className="hidden" />
                        </label>
                        <button type="button" onClick={() => updatePerformanceItem(index, "image_url", "")} className="rounded-md border border-red-200 px-3 text-[10px] font-semibold text-red-600">Xóa ảnh</button>
                      </div>
                    </div>
                  ) : (
                    <label className={`flex h-40 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-neutral-50 text-neutral-500 hover:bg-neutral-100 ${uploadingPerformanceItem === item.id ? "pointer-events-none opacity-60" : ""}`}>
                      <ImagePlus size={22} />
                      <span className="mt-2 text-xs font-semibold">{uploadingPerformanceItem === item.id ? "Đang tải ảnh..." : "Upload ảnh riêng"}</span>
                      <span className="mt-1 text-[10px]">Cloudflare R2 · tối đa 10MB</span>
                      <input type="file" accept="image/*" disabled={uploadingPerformanceItem === item.id} onChange={(event) => uploadPerformanceImage(index, event)} className="hidden" />
                    </label>
                  )}
                </div>
              </div>
            </div>
          ))}
          {performanceContent.items.length === 0 && (
            <div className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50 px-4 py-8 text-center">
              <ImagePlus className="mx-auto mb-2 text-neutral-400" size={24} />
              <p className="text-xs font-semibold text-neutral-700">Chưa có nội dung Performance</p>
              <p className="mt-1 text-[10px] text-neutral-500">Nhấn “Thêm nội dung” để tạo từng khối hình ảnh và mô tả hiệu năng.</p>
            </div>
          )}
        </div>
        <p className="mt-3 text-[10px] text-neutral-400">Ảnh upload lên Cloudflare R2; products.performance_content chỉ lưu URL, tiêu đề, mô tả và thứ tự. Nhấn Lưu sản phẩm để áp dụng.</p>
      </section>

      {/* MOBILE-ONLY PRODUCT GALLERY */}
      <section className="rounded-2xl border border-[#E5E5E5] bg-white p-4 shadow-sm md:p-5">
        <div className="mb-4 flex flex-col gap-3 border-b border-[#E5E5E5] pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-900"><Smartphone size={19} /></div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#222]">Mobile Gallery</h2>
              <p className="mt-0.5 text-[11px] text-neutral-500">Bộ ảnh riêng cho điện thoại. Website ưu tiên ảnh này trên mobile để không phải crop ảnh desktop.</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <label className={`inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#252525] px-3.5 text-xs font-semibold text-white transition hover:bg-[#444444] ${uploadingMobileGallery ? "pointer-events-none opacity-60" : ""}`}>
              <ImagePlus size={15} />{uploadingMobileGallery ? "Đang tải ảnh..." : "Thêm ảnh mobile"}
              <input type="file" accept="image/*" multiple disabled={uploadingMobileGallery} onChange={uploadMobileGalleryImages} className="hidden" />
            </label>
            <button
              type="button"
              onClick={() => setMobileGalleryCollapsed((value) => !value)}
              aria-expanded={!mobileGalleryCollapsed}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[11px] font-semibold text-[#555555] shadow-sm transition hover:bg-[#F5F5F5]"
            >
              {mobileGalleryCollapsed ? "Mở rộng" : "Thu gọn"}
              {mobileGalleryCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
          </div>
        </div>
        {!mobileGalleryCollapsed && (
          <>
            {mobileGalleryImages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E5E5E5] bg-[#F5F5F5] px-4 py-8 text-center">
                <Smartphone className="mx-auto mb-2 text-neutral-400" size={24} />
                <p className="text-sm font-semibold text-neutral-700">Chưa có ảnh mobile riêng</p>
                <p className="mt-1 text-xs text-neutral-400">Thêm ảnh dọc tối ưu cho điện thoại. Nếu chưa có, website tiếp tục dùng Desktop Gallery.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {mobileGalleryImages.map((url, index) => (
                  <div key={`${url}-${index}`} className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
                    <div className="aspect-[4/5] overflow-hidden bg-neutral-50">
                      <img
                        src={url}
                        alt={`${name || "Product"} mobile image ${index + 1}`}
                        className="h-full w-full object-contain"
                        loading="lazy"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1 border-t border-neutral-100 px-2 py-2">
                      <span className="text-[10px] font-semibold text-neutral-500">Ảnh {index + 1}</span>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => moveMobileGalleryImage(index, -1)} disabled={index === 0} title="Di chuyển lên" className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-neutral-200 text-neutral-600 hover:bg-neutral-50 disabled:opacity-30">
                          <ArrowUp size={13} />
                        </button>
                        <button type="button" onClick={() => moveMobileGalleryImage(index, 1)} disabled={index === mobileGalleryImages.length - 1} title="Di chuyển xuống" className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-neutral-200 text-neutral-600 hover:bg-neutral-50 disabled:opacity-30">
                          <ArrowDown size={13} />
                        </button>
                        <button type="button" onClick={() => setMobileGalleryImages((current) => current.filter((_, i) => i !== index))} title="Xóa ảnh mobile" className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-red-200 text-red-600 hover:bg-red-50">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-3 text-[10px] text-neutral-400">
              Ảnh upload lên Cloudflare R2; products.mobile_gallery chỉ lưu URL và thứ tự ảnh. Nhấn Lưu sản phẩm để lưu thay đổi.
            </p>
          </>
        )}
      </section>

      {/* PRODUCT MEDIA — full width for a roomier image workspace */}
      {product.id && (
        <section className="w-full min-w-0">
          <ProductGallery
            key={imageUrl}
            productId={product.id}
            refresh={colorVersion}
            onFeaturedChanged={setImageUrl}
            onSaved={onSaved}
          />
        </section>
      )}

      {/* DÒNG MÁY / COMPATIBILITY */}
      {product.id && (
        <ProductCompatibility
          productId={product.id}
          onSaved={() => setColorVersion((v) => v + 1)}
        />
      )}

 {/* SPECIFICATION + USP */}
{product.id && (
  <div className="grid min-w-0 items-start gap-5 lg:grid-cols-2">
    <section className="min-w-0">
      {specificationCollapsed ? (
        <div className="flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-sm">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#252525]">Thông số kỹ thuật</h3>
            <p className="mt-0.5 text-[11px] text-[#888888]">Thông tin hiển thị trên trang sản phẩm</p>
          </div>
          <button
            type="button"
            onClick={() => setSpecificationCollapsed(false)}
            aria-expanded={false}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[11px] font-semibold text-[#555555] shadow-sm transition hover:bg-[#F5F5F5]"
          >
            Mở rộng <ChevronDown size={14} />
          </button>
        </div>
      ) : (
        <div className="min-w-0">
          <ProductSpecification
            productId={product.id}
            onToggleCollapse={() => setSpecificationCollapsed(true)}
          />
        </div>
      )}
    </section>

    <section className="min-w-0">
      {uspCollapsed ? (
        <div className="flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-sm">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#252525]">USP sản phẩm</h3>
            <p className="mt-0.5 text-[11px] text-[#888888]">Những điểm nổi bật hiển thị trên sản phẩm</p>
          </div>
          <button
            type="button"
            onClick={() => setUspCollapsed(false)}
            aria-expanded={false}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[11px] font-semibold text-[#555555] shadow-sm transition hover:bg-[#F5F5F5]"
          >
            Mở rộng <ChevronDown size={14} />
          </button>
        </div>
      ) : (
        <div className="min-w-0">
          <ProductUSP
            productId={product.id}
            onToggleCollapse={() => setUspCollapsed(true)}
          />
        </div>
      )}
    </section>
  </div>
)}

{/* PRODUCT FAQ */}
{product.id && (
  <ProductFAQs productId={product.id} />
)}

{/* SEO OPTIMIZATION */}
<ProductSeo
  name={name}
  seoTitle={seoTitle}
  setSeoTitle={setSeoTitle}
  seoDescription={seoDescription}
  setSeoDescription={setSeoDescription}
  seoKeywords={seoKeywords}
  setSeoKeywords={setSeoKeywords}
  createSlug={createSlug}
/>

      {/* GIÁ — 3 cột thay vì xếp dọc */}
      <section className="rounded-2xl border border-[#E5E5E5] bg-white p-4 shadow-sm md:p-5">
        <div className="mb-4 flex items-center justify-between border-b border-[#E5E5E5] pb-3">
          <div>
            <h3 className="text-xl font-bold text-[#2D2D2D]">Giá & tồn kho</h3>
            <p className="mt-0.5 text-xs text-neutral-500">
              Giá bán, giá gốc và số lượng sản phẩm. Giá gốc hệ thống: USD.
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          
          {/* GIÁ BÁN */}
          <div className="rounded-xl border border-[#DDD] bg-[#FAFAFA] p-4">
            <label className="mb-1.5 block text-sm font-semibold">
               Giá bán (USD)
            </label>

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-neutral-500">
                $
              </span>

              <input
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-stone-200 bg-white pl-8 pr-3 text-base font-bold focus:border-[#252525] focus:ring-4 focus:ring-[#E5E5E5]"
              />
            </div>

            <p className="mt-2 text-[11px] font-medium text-neutral-700">
              Giá khách thanh toán · USD
            </p>
            <p className="mt-0.5 text-[10px] text-neutral-400">
              Tham khảo: {formatVND(price)}
            </p>
          </div>

          {/* GIÁ GỐC */}
          <div className="rounded-xl border border-[#DDD] bg-[#FAFAFA] p-4">
            <label className="mb-1.5 block text-sm font-semibold">
               Giá gốc
            </label>

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-neutral-500">
                $
              </span>

              <input
                type="number"
                step="0.01"
                min="0"
                value={comparePrice}
                onChange={(e) => setComparePrice(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-stone-200 bg-white pl-8 pr-3 text-base font-bold focus:border-[#252525] focus:ring-4 focus:ring-[#E5E5E5]"
              />
            </div>

            <p className="mt-2 text-[11px] font-medium text-neutral-700">
              Giá gốc · USD
            </p>
            <p className="mt-0.5 text-[10px] text-neutral-400">
              Tham khảo: {formatVND(comparePrice)}
            </p>
          </div>

          {/* TỒN KHO */}
          <div className="rounded-xl border border-[#DDD] bg-[#FAFAFA] p-4">
            <label className="mb-1.5 block text-sm font-semibold">
               Tồn kho
            </label>

            <input
              type="number"
              value={stock}
              onChange={(e) => setStock(Number(e.target.value))}
              className="h-11 w-full rounded-xl border border-stone-200 bg-white px-3 text-base font-semibold focus:border-[#252525] focus:ring-4 focus:ring-[#E5E5E5]"
            />

            <p className="mt-2 text-[11px] text-neutral-500">
              Số lượng còn trong kho.
            </p>
          </div>
        </div>

        {/* GIẢM GIÁ — giữ nguyên logic */}
        {comparePrice > price && (
          <div className="mt-3 flex flex-col gap-3 rounded-xl border border-[#D9D9D9] bg-[#F5F5F5] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <span></span>
              <span className="text-sm font-semibold text-[#252525]">
                Khách đang tiết kiệm
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-lg font-bold text-[#252525]">
                {formatUSD(comparePrice - price)}
              </div>

              <div className="rounded-full bg-[#252525] px-3 py-1 text-xs font-semibold text-white">
                Giảm {Math.round(((comparePrice - price) / comparePrice) * 100)}%
              </div>
            </div>
          </div>
        )}
      </section>

      {/* CATEGORY CREATE MODAL */}
      {categoryModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/25 px-4"
          onMouseDown={() => {
            if (!creatingCategory) setCategoryModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="mb-4">
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-neutral-700">
                Category manager
              </p>

              <h3 className="mt-1 text-lg font-semibold text-neutral-900">
                {categoryModalMode === "child"
                  ? "Thêm danh mục con"
                  : "Thêm danh mục chính"}
              </h3>

              {categoryModalMode === "child" && (
                <p className="mt-1 text-[11px] text-neutral-500">
                  Parent:{" "}
                  <span className="font-semibold text-neutral-700">
                    {
                      parentCategories.find(
                        (item) => item.id === parentCategoryId
                      )?.name
                    }
                  </span>
                </p>
              )}
            </div>

            <label className="mb-1 block text-[11px] font-semibold text-neutral-700">
              Tên danh mục <span className="text-red-500">*</span>
            </label>

            <input
              autoFocus
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !creatingCategory) {
                  e.preventDefault();
                  createCategory();
                }
              }}
              placeholder={
                categoryModalMode === "child"
                  ? "Ví dụ: MagBank Slim"
                  : "Ví dụ: Power Banks"
              }
              className="h-10 w-full rounded-lg border border-neutral-200 px-3 text-sm outline-none focus:border-[#777777] focus:ring-2 focus:ring-[#F5F5F5]"
            />

            <div className="mt-2 rounded-lg bg-[#F5F5F5] px-3 py-2">
              <p className="text-[9px] text-neutral-400">
                Slug sẽ được tạo tự động.
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-neutral-700">
                {newCategoryName
                  ? createSlug(newCategoryName)
                  : "category-slug"}
              </p>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={creatingCategory}
                onClick={() => setCategoryModalOpen(false)}
                className="h-9 rounded-lg border border-neutral-200 bg-white px-4 text-xs font-medium text-neutral-600 hover:bg-neutral-50 disabled:opacity-50"
              >
                Hủy
              </button>

              <button
                type="button"
                disabled={creatingCategory || !newCategoryName.trim()}
                onClick={createCategory}
                className="h-9 rounded-lg bg-[#252525] px-4 text-xs font-semibold text-white hover:bg-[#444444] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creatingCategory ? "Đang tạo..." : "Tạo danh mục"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACTIONS — đồng bộ với toolbar phía trên, chỉ dùng icon */}
      <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
        <button
          type="button"
          onClick={previewProduct}
          title="Xem sản phẩm"
          aria-label="Xem sản phẩm"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white p-0 text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
        >
          <ExternalLink size={16} strokeWidth={1.8} />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            collapse?.();
          }}
          title="Thu gọn"
          aria-label="Thu gọn"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white p-0 text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
        >
          <ChevronUp size={16} strokeWidth={1.8} />
        </button>

        <button
          type="button"
          onClick={save}
          disabled={loading}
          title={loading ? "Đang lưu..." : "Lưu sản phẩm"}
          aria-label={loading ? "Đang lưu..." : "Lưu sản phẩm"}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neutral-900 p-0 text-white shadow-sm transition hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-600 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Save size={16} strokeWidth={1.9} />
        </button>
      </div>
    </div>
  );
}