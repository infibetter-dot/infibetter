import {
  createFileRoute,
  Link,
  notFound,
  useNavigate } from "@tanstack/react-router";

import { queryOptions,
  useQuery,
  useSuspenseQuery } from "@tanstack/react-query";

import NewsletterPopup from "@/components/popup/NewsletterPopup";
import allCardHome from "@/assets/hero/all_cardhome.png";

import { useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type FormEvent } from "react";

import {

  ChevronDown,
  CircleHelp,
  BookOpen,
  SlidersHorizontal,
  Smartphone,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  ShoppingBag,
  Truck,
  ShieldCheck,
  RotateCcw,
  Check,
  X,
  ArrowUpRight,
  PackageCheck,
  BadgeCheck,
  Mail,
  Package,
  CreditCard,
  LockKeyhole,
  Headphones,
  RefreshCw,
  Sparkles,
  Lightbulb,
  BatteryCharging,
  Usb,
  Hand,
  Clock3,
  Leaf,
  Star,
  Palette,
  Award,
  Heart,
  Gift,
  House,
  LampDesk,
  Sofa,
  Users
} from "lucide-react";

// Keep this mapping in sync with the icon keys in admin ProductUSP.tsx.
// Retail renders the exact icon key saved in public.product_usps.icon.
const PRODUCT_USP_ICON_MAP = {
  sparkles: Sparkles,
  lightbulb: Lightbulb,
  shield: ShieldCheck,
  truck: Truck,
  battery: BatteryCharging,
  usb: Usb,
  touch: Hand,
  clock: Clock3,
  leaf: Leaf,
  star: Star,
  palette: Palette,
  award: Award,
  heart: Heart,
  gift: Gift,
  home: House,
  lamp: LampDesk,
  sofa: Sofa,
};


import { toast } from "sonner";
import { trackProductInteraction } from "@/lib/analytics";

import { supabase } from "@/integrations/supabase/client";
import { PayPalButtons, PayPalScriptProvider, FUNDING } from "@paypal/react-paypal-js";

import {

  getCurrency,

  subscribeToCurrencyChange,

  type CurrencyCode,

} from "@/lib/currency-system";

import { useCart } from "@/lib/cart";

import { getImageUrl } from "@/lib/storage";

import ProductReviews from "@/components/ProductReviews";

import { trackViewContent } from "@/lib/meta-pixel";

// Product prices in Supabase are USD. This page formats them locally so the

// product-detail price cannot be affected by a broken/stale shared formatter.

const PRODUCT_CURRENCY_RATES: Record<CurrencyCode, number> = {

  USD: 1,

  VND: 25500,

  CAD: 1.38,

  AUD: 1.52,

  EUR: 0.88,

  GBP: 0.75,

  SGD: 1.28,

};

const PRODUCT_CURRENCY_LOCALES: Record<CurrencyCode, string> = {

  USD: "en-US",

  VND: "vi-VN",

  CAD: "en-CA",

  AUD: "en-AU",

  EUR: "de-DE",

  GBP: "en-GB",

  SGD: "en-SG",

};

function formatProductPrice(

  value: number | string | null | undefined,

  currency: CurrencyCode,

): string {

  const usd = Number(value);

  const activeCurrency = PRODUCT_CURRENCY_RATES[currency] !== undefined

    ? currency

    : "USD";

  if (!Number.isFinite(usd)) {

    return new Intl.NumberFormat("en-US", {

      style: "currency",

      currency: "USD",

      minimumFractionDigits: 2,

      maximumFractionDigits: 2,

    }).format(0);

  }

  const converted = usd * PRODUCT_CURRENCY_RATES[activeCurrency];

  const fractionDigits = activeCurrency === "VND" ? 0 : 2;

  return new Intl.NumberFormat(PRODUCT_CURRENCY_LOCALES[activeCurrency], {

    style: "currency",

    currency: activeCurrency,

    minimumFractionDigits: fractionDigits,

    maximumFractionDigits: fractionDigits,

  }).format(converted);

}

const productOptions = (slug: string) =>

  queryOptions({

    queryKey: ["product", slug],

    // Product visibility can change in Admin; keep this page query fresh.
    staleTime: 0,
    refetchOnMount: "always",

    queryFn: async () => {

      const { data, error } = await supabase

        .from("products")

        .select(`

          included_in_box,

          short_description,

          plug_type,

          id,

          slug,

          name,

          description,

          price,

          compare_at_price,

          stock,

          image_url,

          mobile_gallery,

          take_a_closer_look,

          brand_story_images,

          brand_story_headline,

          brand_story_description,

          brand_story_button_text,

          brand_story_button_url,

          performance_content,

          dimensions,

          material,

          color,

          light_source,

          power_source,

          warranty,

          seo_title,

          seo_description,

          category_id,

          product_images(

  id,

  image_url,

  sort_order,

  color_id,

  is_lifestyle,

  image_type

)

          product_colors(

            id,

            name,

            hex

          ),

          product_variants (

            id,

            device_model_id,

            color_id,

            price,

            compare_at_price,

            stock,

            image_url,

            sort_order,

            is_active

          ),

          product_specifications(

            id,

            label,

            value,

            sort_order

          ),

          product_usps(

            id,

            title,

            icon,

            sort_order

          ),

          product_faqs(

            id,

            question,

            answer,

            sort_order,

            is_visible

          )

        `)

        .eq("slug", slug)

        .maybeSingle();

      if (error) {

        console.error("PRODUCT QUERY ERROR:", error);

        throw new Error(error.message);

      }

      if (!data) {

        throw notFound();

      }

      // Load related product data explicitly. This avoids relying on nested

      // PostgREST relationships for colors and variants.

      const [

        specificationsResult,

        faqsResult,

        uspsResult,

        colorsResult,

        variantsResult,

      ] = await Promise.all([

        supabase.from("product_specifications")

          .select("id, label, value, sort_order")

          .eq("product_id", data.id)

          .order("sort_order", { ascending: true }),

        supabase.from("product_faqs")

          .select("id, question, answer, sort_order, is_visible")

          .eq("product_id", data.id)

          .order("sort_order", { ascending: true }),

        supabase.from("product_usps")

          .select("id, title, icon, sort_order")

          .eq("product_id", data.id)

          .order("sort_order", { ascending: true }),

        supabase.from("product_colors")

          .select("id, name, hex")

          .eq("product_id", data.id)

          .order("name", { ascending: true }),

        supabase.from("product_variants")

          .select("id, device_model_id, color_id, price, compare_at_price, stock, image_url, sort_order, is_active")

          .eq("product_id", data.id)

          .eq("is_active", true)

          .order("sort_order", { ascending: true }),

      ]);

      if (specificationsResult.error) console.error("PRODUCT SPECIFICATIONS QUERY ERROR:", specificationsResult.error);

      if (faqsResult.error) console.error("PRODUCT FAQS QUERY ERROR:", faqsResult.error);

      if (uspsResult.error) console.error("PRODUCT USPs QUERY ERROR:", uspsResult.error);

      if (colorsResult.error) console.error("PRODUCT COLORS QUERY ERROR:", colorsResult.error);

      if (variantsResult.error) console.error("PRODUCT VARIANTS QUERY ERROR:", variantsResult.error);

      const colors = colorsResult.data ?? [];

      const variants = variantsResult.data ?? [];

      const deviceModelIds = Array.from(

        new Set(

          variants

            .map((variant: any) => variant?.device_model_id)

            .filter(Boolean)

            .map((id: any) => String(id)),

        ),

      );

      let deviceModels: any[] = [];

      if (deviceModelIds.length > 0) {

        const { data: modelData, error: modelError } = await supabase

          .from("device_models")

          .select("id, name")

          .in("id", deviceModelIds);

        if (modelError) {

          console.error("DEVICE MODEL QUERY ERROR:", modelError);

        } else {

          deviceModels = modelData ?? [];

        }

      }

      const deviceModelMap = new Map(

        deviceModels.map((model: any) => [String(model.id), model.name]),

      );

      const variantsWithModels = variants.map((variant: any) => ({

        ...variant,

        device_model_name: deviceModelMap.get(String(variant.device_model_id)) ?? null,

      }));

      const relatedResult = await supabase
        .from("products")
        .select("id, slug, name, price, compare_at_price, image_url, stock, is_active, status")
        .eq("category_id", data.category_id!)
        // Admin hides products by setting is_active = false.
        // Exclude them in the database query, before building recommendations.
        .eq("is_active", true)
        .neq("id", data.id)
        .limit(30);

      if (relatedResult.error) {
        console.error("RELATED PRODUCTS QUERY ERROR:", relatedResult.error);
      }

      // Match Admin Products and Checkout visibility rules:
      // only active products that are not marked as hidden can be recommended.
      const visibleRelatedProducts = (relatedResult.data ?? [])
        .filter((item: any) => {
          const status = String(item?.status ?? "").trim().toLowerCase();

          // Only show products that are explicitly active and not hidden in Admin.
          return item?.is_active === true && status !== "hidden";
        })
        .slice(0, 4);

      return {
        product: {
          ...data,
          product_colors: colors,
          product_variants: variantsWithModels,
          product_specifications: specificationsResult.data ?? data.product_specifications ?? [],
          product_faqs: faqsResult.data ?? data.product_faqs ?? [],
          product_usps: uspsResult.data ?? data.product_usps ?? [],
        },
        related: visibleRelatedProducts,
      };

    },

  });

export const Route = createFileRoute("/products/$slug")({

  loader: ({ context, params }) =>

    // ensureQueryData may return cached product data without refreshing it.
    // fetchQuery refreshes stale visibility data when entering the product page.
    context.queryClient.fetchQuery(productOptions(params.slug)),

  component: ProductPage,

});

const PRODUCT_PAYPAL_OPTIONS = {
  "client-id": import.meta.env.VITE_PAYPAL_CLIENT_ID,
  currency: "USD",
  intent: "capture",
  locale: "en_US",
  components: "buttons",
  "disable-funding": "venmo",
};

type DirectPayPalCheckoutProps = {
  product: any;
  quantity: number;
  price: number;
  image: string | null;
  colorId?: string | null;
  colorName?: string | null;
  colorHex?: string | null;
  variantId?: string | null;
  deviceModelId?: string | null;
  deviceModelName?: string | null;
  plugType?: string | null;
  disabled?: boolean;
};

function DirectPayPalCheckout(props: DirectPayPalCheckoutProps) {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const checkout = {
    checkout_flow: "express",
    full_name: "",
    email: "",
    phone: "",
    address: "",
    address_line_2: "",
    city: "",
    state: "",
    district: "",
    ward: "",
    postal_code: "",
    country_code: "US",
    billing_same_as_shipping: true,
    billing: null,
    notes: "Direct PayPal checkout from product page | Country: US | Shipping: standard",
    subtotal: Number((props.price * props.quantity).toFixed(2)),
    shipping_fee: 0,
    discount_amount: 0,
    shipping_discount: 0,
    customer_discount: 0,
    total: Number((props.price * props.quantity).toFixed(2)),
    items: [{
      product_id: String(props.product.id),
      product_name: props.product.name,
      quantity: Number(props.quantity),
      unit_price: Number(Number(props.price).toFixed(2)),
      product_image: props.image,
      product_color_id: props.colorId ?? null,
      color_name: props.colorName ?? null,
      color_hex: props.colorHex ?? null,
      variant_id: props.variantId ?? null,
      device_model_id: props.deviceModelId ?? null,
      device_model_name: props.deviceModelName ?? null,
      plug_type: props.plugType ?? null,
    }],
  };

  async function createOrder() {
    if (props.disabled || submitting) {
      throw new Error("This product is currently unavailable.");
    }

    const { data, error } = await supabase.functions.invoke("paypal-create-order", {
      body: {
        checkout,
        checkout_flow: "express",
        currency: "USD",
        payment_method: "paypal",
      },
    });

    if (error || !data?.success || !data?.orderId) {
      console.error("PRODUCT PAYPAL CREATE ORDER ERROR", { error, data });
      throw new Error(data?.error ?? "Unable to create the PayPal order.");
    }
    return String(data.orderId);
  }

  async function captureOrder(orderId: string) {
    if (submitting) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("paypal-capture-order", {
        body: { orderId },
      });
      const captureCompleted = data?.captureStatus === "COMPLETED" &&
        data?.paymentConfirmed === true && data?.paymentStatus === "paid";
      const capturePending = data?.captureStatus === "PENDING" && data?.paymentStatus === "pending";

      if (error || !data?.dbOrderId || (!captureCompleted && !capturePending)) {
        console.error("PRODUCT PAYPAL CAPTURE ERROR", { error, data });
        throw new Error(data?.error ?? "Unable to confirm payment and save your order.");
      }

      if (captureCompleted) {
        const win = window as Window & { dataLayer?: Array<Record<string, unknown>> };
        win.dataLayer = win.dataLayer || [];
        win.dataLayer.push({ ecommerce: null });
        win.dataLayer.push({
          event: "purchase",
          ecommerce: {
            transaction_id: String(data.dbOrderId),
            value: checkout.total,
            currency: "USD",
            items: checkout.items.map((item) => ({
              item_id: item.product_id,
              item_name: item.product_name,
              item_brand: "INFIBETTER",
              price: item.unit_price,
              quantity: item.quantity,
              item_variant: [item.color_name, item.plug_type ? `Plug ${item.plug_type}` : null, item.device_model_name]
                .filter(Boolean).join(" / ") || undefined,
            })),
          },
        });
      }

      localStorage.setItem("infibetter_last_order", JSON.stringify({
        id: data.dbOrderId,
        created_at: new Date().toISOString(),
        full_name: "",
        phone: "",
        email: "",
        address: "",
        city: "United States",
        payment_method: "paypal",
        payment_status: data.paymentStatus,
        subtotal: checkout.subtotal,
        shipping: checkout.shipping_fee,
        total: checkout.total,
        shipping_method: "standard",
        estimated_delivery: "",
        items: checkout.items,
      }));

      if (capturePending) {
        toast.info("Your order was saved, but PayPal has not confirmed the payment yet.");
      } else {
        toast.success("Payment confirmed and order saved.");
      }
      navigate({ to: "/order-success" });
    } catch (error) {
      console.error("DIRECT PAYPAL PAYMENT ERROR", error);
      toast.error(error instanceof Error ? error.message : "PayPal payment failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
      <div className="w-full min-w-0 overflow-hidden rounded-md">
        <PayPalButtons
          fundingSource={FUNDING.PAYPAL}
          disabled={Boolean(props.disabled) || submitting}
          style={{ layout: "vertical", shape: "rect", color: "gold", label: "pay", height: 48 }}
          createOrder={createOrder}
          onApprove={async (data) => { await captureOrder(data.orderID); }}
          onCancel={() => toast.info("PayPal checkout was cancelled.")}
          onError={(error) => {
            console.error("DIRECT PRODUCT PAYPAL BUTTON ERROR", error);
            toast.error("PayPal could not complete the payment.");
          }}
        />
      </div>
  );
}

function ProductPage() {

  const { slug } = Route.useParams();

  const navigate = useNavigate();

  const cart = useCart();

  // INFIBETTER product prices are stored as USD in Supabase.

  const [currency, setCurrencyState] = useState<CurrencyCode>(() =>

    getCurrency(),

  );

  const safeCurrency: CurrencyCode =

    currency || getCurrency() || "USD";

  useEffect(() => {

    return subscribeToCurrencyChange(setCurrencyState);

  }, []);

  const { data } = useSuspenseQuery(productOptions(slug));

  const { product, related } = data;
  const [isProductSpecsOpen, setIsProductSpecsOpen] = useState(true);
  const compatiblePlugTypes = String(product.plug_type ?? "")
    .split(",")
    .map((type: string) => type.trim().toUpperCase())
    .filter((type: string) => ["US", "EU", "UK", "AU"].includes(type));
  const [selectedPlugType, setSelectedPlugType] = useState<string>(
    compatiblePlugTypes[0] ?? "",
  );

  // Keep the rating summary in sync with the visible customer reviews.
  const productReviewSummaryQuery = useQuery({
    queryKey: ["product-review-summary", product.id],
    enabled: Boolean(product.id),
    queryFn: async () => {
      const { data: reviewRows, error } = await supabase
        .from("product_reviews")
        .select("rating")
        .eq("product_id", product.id)
        .eq("is_visible", true);

      if (error) {
        console.error("PRODUCT REVIEW SUMMARY ERROR:", error);
        return [] as Array<{ rating: number }>;
      }

      return (reviewRows ?? []) as Array<{ rating: number }>;
    },
    staleTime: 60_000,
  });

  const productReviewSummary = useMemo(() => {
    const rows = productReviewSummaryQuery.data ?? [];
    if (rows.length === 0) return null;
    const average =
      rows.reduce((sum, review) => sum + Number(review.rating || 0), 0) /
      rows.length;
    return { average, total: rows.length };
  }, [productReviewSummaryQuery.data]);

  const [selectedImage, setSelectedImage] = useState("");

  const [selectedColor, setSelectedColor] = useState<any>(

    product.product_colors?.[0] ?? null,

  );

  const [selectedModel, setSelectedModel] = useState("");

  const [isModelSelectOpen, setIsModelSelectOpen] = useState(false);

  const [activeModelIndex, setActiveModelIndex] = useState(0);

  const modelSelectRef = useRef<HTMLDivElement | null>(null);

  const videoCarouselRef = useRef<HTMLDivElement | null>(null);
  const lifestyleGalleryRef = useRef<HTMLDivElement | null>(null);
  const [activeHighlightIndex, setActiveHighlightIndex] = useState(0);
  const [isDesktopHighlightPlaying, setIsDesktopHighlightPlaying] = useState(false);

  const [activeCloserLookIndex, setActiveCloserLookIndex] = useState(-1);

  // Scroll-linked zoom: each "See it in real life" image gently enlarges
  // as it approaches the center of the viewport, then eases back as the user
  // scrolls past it. This is tied to scroll position rather than a one-time trigger.
  useEffect(() => {
    const gallery = lifestyleGalleryRef.current;
    if (!gallery) return;

    const images = Array.from(
      gallery.querySelectorAll<HTMLImageElement>("img[data-lifestyle-scroll-zoom]"),
    );
    if (!images.length || typeof window === "undefined") return;

    let frame = 0;
    const updateZoom = () => {
      frame = 0;
      const viewportCenter = window.innerHeight * 0.5;
      const influenceRange = Math.max(window.innerHeight * 0.72, 1);

      images.forEach((image) => {
        const rect = image.getBoundingClientRect();
        const imageCenter = rect.top + rect.height * 0.5;
        const distance = Math.abs(imageCenter - viewportCenter);
        const progress = Math.max(0, 1 - distance / influenceRange);
        const easedProgress = progress * progress * (3 - 2 * progress);
        const scale = 1 + easedProgress * 0.10;
        image.style.setProperty("--scroll-zoom-scale", scale.toFixed(4));
      });
    };

    const requestUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateZoom);
    };

    updateZoom();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);

    return () => {
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [product.id]);

  const [quantity, setQuantity] = useState(1);
  const [isShortDescriptionExpanded, setIsShortDescriptionExpanded] = useState(false);
  const primaryAddToCartRef = useRef<HTMLButtonElement | null>(null);
  const [showStickyAddToCart, setShowStickyAddToCart] = useState(false);
  const [activeTrustInfo, setActiveTrustInfo] = useState<{
    title: string;
    description: string;
    icon: typeof Truck;
  } | null>(null);

  useEffect(() => {
    if (!activeTrustInfo) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveTrustInfo(null);
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [activeTrustInfo]);

  useEffect(() => {
    const button = primaryAddToCartRef.current;
    if (!button || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyAddToCart(
          !entry.isIntersecting && entry.boundingClientRect.bottom < 0,
        );
      },
      { threshold: 0.01 },
    );

    observer.observe(button);
    return () => observer.disconnect();
  }, [product.id]);

  const [openSpecs, setOpenSpecs] = useState(false);

  const [openProductFaq, setOpenProductFaq] = useState<string | null>(null);

  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [contactSubmitting, setContactSubmitting] = useState(false);

  async function handleProductContactSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (contactSubmitting) return;

    const customerName = contactName.trim();
    const customerEmail = contactEmail.trim();
    const customerMessage = contactMessage.trim();

    if (!customerName || !customerEmail || !customerMessage) {
      toast.error("Please complete all fields.");
      return;
    }

    setContactSubmitting(true);

    try {
      const { error } = await supabase.from("support_requests").insert({
        customer_name: customerName,
        customer_email: customerEmail,
        issue_type: "Product Information",
        message: `Product: ${product.name}\n\n${customerMessage}`,
        page_url: window.location.href,
        status: "new",
      });

      if (error) throw error;

      toast.success("Your message has been sent. Our team will get back to you.");
      setContactName("");
      setContactEmail("");
      setContactMessage("");
    } catch (error: any) {
      console.error("PRODUCT SUPPORT REQUEST ERROR:", error);
      toast.error(
        error?.message
          ? `Unable to send your message: ${error.message}`
          : "Unable to send your message. Please try again.",
      );
    } finally {
      setContactSubmitting(false);
    }
  }

  const productImages = useMemo(() => {
    // The Admin-selected Thumbnail is stored in products.image_url.
    // Always place it first in the Retail gallery, regardless of sort_order.
    const images = (product.product_images ?? [])
      .filter(
        (item: any) =>
          item?.image_url &&
          item?.is_lifestyle !== true &&
          item?.image_type !== "video" &&
          !/\\.(mp4|webm)(?:$|[?#])/i.test(item.image_url),
      )
      .slice()
      .sort(
        (a: any, b: any) =>
          Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0),
      );

    const featuredUrl =
      typeof product.image_url === "string" ? product.image_url.trim() : "";

    if (!featuredUrl) return images;

    const featuredIndex = images.findIndex(
      (item: any) => item.image_url === featuredUrl,
    );

    // Keep the cover visible even if its URL has no product_images row.
    if (featuredIndex === -1) {
      return [
        {
          id: "main",
          image_url: featuredUrl,
          color_id: null,
          is_lifestyle: false,
        },
        ...images,
      ];
    }

    const [featuredImage] = images.splice(featuredIndex, 1);
    return [featuredImage, ...images];
  }, [product]);

  const lifestyleImages = useMemo(

    () =>

      (product.product_images ?? [])

        .filter(

          (item: any) =>

            item?.image_url &&

            item?.is_lifestyle === true,

        )

        .sort(

          (a: any, b: any) =>

            Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0),

        ),

    [product],

  );

  // Images uploaded in Admin > Mobile Gallery are used by the
  // "See it in real life" section on mobile. Supports URL arrays and
  // object arrays so existing saved data remains compatible.
  const mobileGalleryImages = useMemo(() => {
    const raw = product.mobile_gallery;
    let entries: any[] = [];

    if (Array.isArray(raw)) {
      entries = raw;
    } else if (typeof raw === "string" && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        entries = Array.isArray(parsed) ? parsed : [];
      } catch {
        entries = [];
      }
    }

    return entries
      .map((item: any, index: number) => {
        const imageUrl = typeof item === "string"
          ? item
          : item?.image_url || item?.url || item?.src;
        return imageUrl
          ? { id: item?.id ?? `mobile-gallery-${index}`, image_url: imageUrl }
          : null;
      })
      .filter((item: any): item is { id: string; image_url: string } => Boolean(item));
  }, [product.mobile_gallery]);

  // Brand Story uses only its own database field; never falls back to other galleries.
  const brandStoryImages = useMemo(() => {
    const raw = product.brand_story_images;
    let entries: any[] = [];
    if (Array.isArray(raw)) entries = raw;
    else if (raw && typeof raw === "object" && Array.isArray(raw.images)) entries = raw.images;
    else if (typeof raw === "string" && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        entries = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.images) ? parsed.images : [];
      } catch { entries = []; }
    }
    return entries.map((item: any, index: number) => {
      const imageUrl = typeof item === "string" ? item : item?.image_url || item?.url || item?.src;
      return imageUrl ? { id: item?.id ?? `brand-story-${index}`, image_url: imageUrl } : null;
    }).filter((item: any): item is { id: string; image_url: string } => Boolean(item));
  }, [product.brand_story_images]);

  // Performance content is managed independently in Admin and uses its own R2 images.
  // Never substitute product gallery, lifestyle, Brand Story or Closer Look images here.
  const performanceContent = useMemo(() => {
    const raw = product.performance_content;
    let saved: any = raw;
    if (typeof raw === "string" && raw.trim()) {
      try { saved = JSON.parse(raw); } catch { saved = null; }
    }
    const items = (Array.isArray(saved?.items) ? saved.items : [])
      .map((item: any, index: number) => ({
        id: String(item?.id ?? `performance-${index + 1}`),
        eyebrow: typeof item?.eyebrow === "string" ? item.eyebrow.trim() : "",
        headline: typeof item?.headline === "string" ? item.headline.trim() : "",
        description: typeof item?.description === "string" ? item.description.trim() : "",
        image_url: typeof item?.image_url === "string" ? item.image_url.trim() : "",
        sort_order: Number.isFinite(Number(item?.sort_order)) ? Number(item.sort_order) : index,
      }))
      .filter((item: any) => item.headline || item.description || item.image_url)
      .sort((a: any, b: any) => a.sort_order - b.sort_order);
    return {
      eyebrow: typeof saved?.eyebrow === "string" && saved.eyebrow.trim() ? saved.eyebrow.trim() : "Performance",
      headline: typeof saved?.headline === "string" ? saved.headline.trim() : "",
      description: typeof saved?.description === "string" ? saved.description.trim() : "",
      items,
    };
  }, [product.performance_content]);

  // Get the highlights uses separate Admin sources by breakpoint:
  // Desktop = Media Library > Lifestyle; Mobile = Admin > Mobile Gallery.
  const desktopHighlightImages = lifestyleImages;
  const mobileHighlightImages = mobileGalleryImages;

  // Desktop highlights autoplay; mobile swipe behavior remains unchanged.
  useEffect(() => {
    if (!isDesktopHighlightPlaying || desktopHighlightImages.length < 2) return;
    const timer = window.setInterval(() => {
      const container = lifestyleGalleryRef.current?.querySelector<HTMLElement>(".desktop-highlight-scroll");
      if (!container) return;
      const cards = Array.from(container.querySelectorAll<HTMLElement>("article"));
      if (!cards.length) return;
      const nextIndex = (activeHighlightIndex + 1) % cards.length;
      container.scrollTo({ left: cards[nextIndex].offsetLeft - container.offsetLeft, behavior: "smooth" });
      setActiveHighlightIndex(nextIndex);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isDesktopHighlightPlaying, activeHighlightIndex, desktopHighlightImages.length]);

  // Take a Closer Look is independent from Mobile Gallery and Lifestyle images.
  // Read the JSONB field directly and ignore incomplete hotspot records.
  const closerLookData = useMemo(() => {
    const raw = product.take_a_closer_look;
    let saved: any = raw;
    if (typeof raw === "string" && raw.trim()) {
      try { saved = JSON.parse(raw); } catch { saved = null; }
    }
    const imageUrl = typeof saved?.image_url === "string" ? saved.image_url.trim() : "";
    const features = (Array.isArray(saved?.features) ? saved.features : [])
      .map((item: any, index: number) => ({
        id: String(item?.id ?? `closer-feature-${index + 1}`),
        x: Math.min(100, Math.max(0, Number(item?.x) || 0)),
        y: Math.min(100, Math.max(0, Number(item?.y) || 0)),
        title: typeof item?.title === "string" ? item.title.trim() : "",
        description: typeof item?.description === "string" ? item.description.trim() : "",
        image_url: typeof item?.image_url === "string" ? item.image_url.trim() : "",
        sort_order: Number.isFinite(Number(item?.sort_order)) ? Number(item.sort_order) : index,
      }))
      .filter((item: any) => item.title || item.description)
      .sort((a: any, b: any) => a.sort_order - b.sort_order);
    return { image_url: imageUrl, features };
  }, [product.take_a_closer_look]);

  // Lifestyle images gently zoom in while entering the viewport,
  // then return to their original scale when scrolled out.
  useEffect(() => {
    const images = document.querySelectorAll<HTMLImageElement>(
      "img[data-lifestyle-zoom]"
    );

    if (!images.length || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const image = entry.target as HTMLImageElement;
          image.classList.toggle("scale-[1.06]", entry.isIntersecting);
        });
      },
      {
        threshold: 0.4,
        rootMargin: "0px 0px -8% 0px",
      }
    );

    images.forEach((image) => observer.observe(image));

    return () => observer.disconnect();
  }, [product.id, lifestyleImages.length, mobileGalleryImages.length]);

  // Product videos are displayed in their own horizontal carousel below Lifestyle.

  const productVideos = useMemo(

    () =>

      (product.product_images ?? [])

        .filter(

          (item: any) =>

            item?.image_url &&

            (

              item?.image_type === "video" ||

              /\.(mp4|webm)(?:$|[?#])/i.test(item.image_url)

            ),

        )

        .sort(

          (a: any, b: any) =>

            Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0),

        ),

    [product],

  );

  useEffect(() => {

    const firstColor = product.product_colors?.[0] ?? null;

    const firstColorImages = firstColor

      ? productImages.filter(

          (image: any) =>

            String(image?.color_id ?? "") === String(firstColor.id),

        )

      : [];

    const featuredImage = productImages.find(
      (image: any) => image?.image_url === product.image_url,
    );
    const colorImage =
      featuredImage ??
      firstColorImages[0] ??
      productImages[0];

    setSelectedColor(firstColor);
    setSelectedPlugType(compatiblePlugTypes[0] ?? "");

    const firstVariant = (product.product_variants ?? []).find(

      (variant: any) =>

        variant?.is_active !== false &&

        String(variant?.color_id ?? "") === String(firstColor?.id ?? ""),

    );

    setSelectedModel(firstVariant?.device_model_name ?? "");

    setSelectedImage(

      colorImage?.image_url ||

        product.image_url ||

        productImages[0]?.image_url ||

        "",

    );

    setQuantity(1);

  }, [product.id, product.image_url, productImages]);

  function handleColorChange(color: any) {

    setSelectedColor(color);

    const modelsForColor = Array.from(

      new Set(

        (product.product_variants ?? [])

          .filter((variant: any) =>

            variant?.is_active !== false &&

            variant?.device_model_name &&

            String(variant?.color_id ?? "") === String(color?.id ?? ""),

          )

          .map((variant: any) => String(variant.device_model_name).trim())

          .filter(Boolean),

      ),

    );

    setSelectedModel((current) =>

      current && modelsForColor.includes(current)

        ? current

        : modelsForColor[0] ?? "",

    );

    const colorImages = productImages.filter(

      (image: any) => String(image?.color_id ?? "") === String(color?.id ?? ""),

    );

    const colorImage = colorImages[0];

    if (colorImage?.image_url) setSelectedImage(colorImage.image_url);

  }

  const activeImage =

    selectedImage ||

    product.image_url ||

    productImages[0]?.image_url ||

    "";

  const activeMedia = productImages.find(

    (item: any) => item?.image_url === activeImage,

  );

  const isActiveVideo =

    activeMedia?.image_type === "video" ||

    /\.(mp4|webm)(?:$|[?#])/i.test(activeImage);

  const compatibleModels = Array.from(

    new Set(

      (product.product_variants ?? [])

        .filter((variant: any) =>

          variant?.is_active !== false &&

          variant?.device_model_name &&

          (!selectedColor?.id ||

            String(variant?.color_id ?? "") === String(selectedColor.id)),

        )

        .map((variant: any) => String(variant.device_model_name).trim())

        .filter(Boolean),

    ),

  );

  const selectedVariant =

    (product.product_variants ?? []).find((variant: any) =>

      variant?.is_active !== false &&

      String(variant?.color_id ?? "") === String(selectedColor?.id ?? "") &&

      String(variant?.device_model_name ?? "").trim() === selectedModel,

    ) ?? null;

  const inStock = selectedVariant

    ? Number(selectedVariant.stock ?? 0) > 0

    : Number(product.stock ?? 0) > 0;

  const price = Number(selectedVariant?.price ?? product.price) || 0;

  // Meta Pixel: record the selected product/variant price in USD.

  useEffect(() => {

    trackViewContent({

      id: String(product.id),

      name: product.name,

      price,

      currency: "USD",

    });

  }, [product.id, product.name, price]);

  // GA4: send product detail data to GTM without changing Meta Pixel tracking.

  useEffect(() => {

    // Wait for the default compatible model to be selected when variants exist.

    if (compatibleModels.length > 0 && !selectedVariant) return;

    const win = window as Window & {

      dataLayer?: Array<Record<string, unknown>>;

    };

    win.dataLayer = win.dataLayer || [];

    win.dataLayer.push({ ecommerce: null });

    win.dataLayer.push({

      event: "view_item",

      ecommerce: {

        currency: "USD",

        value: price,

        items: [

          {

            item_id: String(product.id),

            item_name: product.name,

            item_brand: "INFIBETTER",

            item_variant:

              selectedVariant?.device_model_name ||

              selectedColor?.name ||

              undefined,

            price,

            quantity: 1,

          },

        ],

      },

    });

  }, [

    product.id,

    product.name,

    price,

    selectedVariant?.id,

    selectedVariant?.device_model_name,

    selectedColor?.name,

    compatibleModels.length,

  ]);

  const comparePrice = Number(

    selectedVariant?.compare_at_price ?? product.compare_at_price,

  ) || 0;

  const hasDiscount = comparePrice > price;

  const discountPercent = hasDiscount

    ? Math.round(((comparePrice - price) / comparePrice) * 100)

    : 0;

  useEffect(() => {

    if (!isModelSelectOpen) return;

    function handlePointerDown(event: PointerEvent) {

      const target = event.target as Node;

      if (!modelSelectRef.current?.contains(target)) {

        setIsModelSelectOpen(false);

      }

    }

    function handleKeyDown(event: KeyboardEvent) {

      if (event.key === "Escape") {

        setIsModelSelectOpen(false);

      }

    }

    document.addEventListener("pointerdown", handlePointerDown);

    document.addEventListener("keydown", handleKeyDown);

    return () => {

      document.removeEventListener("pointerdown", handlePointerDown);

      document.removeEventListener("keydown", handleKeyDown);

    };

  }, [isModelSelectOpen]);

  const selectedModelIndex = Math.max(

    0,

    compatibleModels.findIndex((model) => model === selectedModel),

  );

  const openModelSelect = () => {

    const nextIndex = selectedModelIndex >= 0 ? selectedModelIndex : 0;

    setActiveModelIndex(nextIndex);

    setIsModelSelectOpen(true);

  };

  const closeModelSelect = () => {

    setIsModelSelectOpen(false);

  };

  const handleModelSelect = (model: string) => {

    setSelectedModel(model);

    closeModelSelect();

  };

  const handleModelKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {

    if (!compatibleModels.length) return;

    if (event.key === "Enter" || event.key === " ") {

      event.preventDefault();

      if (!isModelSelectOpen) {

        openModelSelect();

        return;

      }

      handleModelSelect(compatibleModels[activeModelIndex] ?? compatibleModels[0]);

      return;

    }

    if (event.key === "ArrowDown") {

      event.preventDefault();

      if (!isModelSelectOpen) {

        openModelSelect();

        return;

      }

      setActiveModelIndex((index) =>

        Math.min(index + 1, compatibleModels.length - 1),

      );

      return;

    }

    if (event.key === "ArrowUp") {

      event.preventDefault();

      if (!isModelSelectOpen) {

        openModelSelect();

        return;

      }

      setActiveModelIndex((index) => Math.max(index - 1, 0));

      return;

    }

    if (event.key === "Home") {

      event.preventDefault();

      setActiveModelIndex(0);

      return;

    }

    if (event.key === "End") {

      event.preventDefault();

      setActiveModelIndex(compatibleModels.length - 1);

    }

  };

  const includedInBox = Array.isArray(product.included_in_box)
    ? product.included_in_box.filter((item: any) => item && (item.name || item.title))
    : [];

  const specs = (product.product_specifications ?? [])

    .slice()

    .sort((a: any, b: any) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0));

  const usps = (product.product_usps ?? [])

    .slice()

    .sort((a: any, b: any) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0));

  const productFaqs = (product.product_faqs ?? [])

    .filter((faq: any) => faq?.is_visible !== false)

    .slice()

    .sort(

      (a: any, b: any) =>

        Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0),

    );

  function addToCart() {

    if (!inStock) {

      toast.error("This product is currently out of stock");

      return;

    }

    // Cart thumbnails should use the product's representative image,
    // not whichever gallery image the customer last viewed.
    // Prefer the product cover, then the selected color's first gallery image,
    // then the first valid product image, with the active image as a last fallback.
    const selectedColorImage = productImages.find(
      (item: any) =>
        item?.image_url &&
        selectedColor?.id &&
        String(item?.color_id ?? "") === String(selectedColor.id),
    )?.image_url;

    const image =
      (typeof product.image_url === "string" && product.image_url.trim()
        ? product.image_url.trim()
        : null) ||
      selectedColorImage ||
      productImages.find((item: any) => typeof item?.image_url === "string" && item.image_url.trim())?.image_url ||
      (typeof activeImage === "string" && activeImage.trim()
        ? activeImage.trim()
        : null) ||
      null;

    cart.add(

      {

        id: product.id,

        slug: product.slug,

        name: product.name,

        price,

        image,

        productColorId: selectedColor?.id,

        colorName: selectedColor?.name,

        colorHex: selectedColor?.hex,

        variantId: selectedVariant?.id,

        deviceModelId: selectedVariant?.device_model_id,

        deviceModelName: selectedVariant?.device_model_name,

        plugType: selectedPlugType || undefined,

      } as any,

      quantity,

    );

    // GA4: track a successful add-to-cart action through GTM.

    const win = window as Window & {

      dataLayer?: Array<Record<string, unknown>>;

    };

    win.dataLayer = win.dataLayer || [];

    win.dataLayer.push({ ecommerce: null });

    win.dataLayer.push({

      event: "add_to_cart",

      ecommerce: {

        currency: "USD",

        value: price * quantity,

        items: [

          {

            item_id: String(product.id),

            item_name: product.name,

            item_brand: "INFIBETTER",

            item_variant:

              selectedVariant?.device_model_name ||

              selectedColor?.name ||

              undefined,

            price,

            quantity,

          },

        ],

      },

    });

    toast.success("Added to cart");
    window.dispatchEvent(new Event("infibetter:open-cart"));

  }

  function buyNow() {
    if (!inStock) {
      toast.error("This product is currently out of stock");
      return;
    }

    // Add the selected product/variant to the cart, then continue to the
    // existing checkout page where the real PayPal SDK button creates and
    // captures the payment through paypal-create-order/paypal-capture-order.
    // Do not open the cart drawer or fire add_to_cart for this express intent.
    const selectedColorImage = productImages.find(
      (item: any) =>
        item?.image_url &&
        selectedColor?.id &&
        String(item?.color_id ?? "") === String(selectedColor.id),
    )?.image_url;

    const image =
      (typeof product.image_url === "string" && product.image_url.trim()
        ? product.image_url.trim()
        : null) ||
      selectedColorImage ||
      productImages.find((item: any) => typeof item?.image_url === "string" && item.image_url.trim())?.image_url ||
      (typeof activeImage === "string" && activeImage.trim() ? activeImage.trim() : null) ||
      null;

    cart.add(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        price,
        image,
        productColorId: selectedColor?.id,
        colorName: selectedColor?.name,
        colorHex: selectedColor?.hex,
        variantId: selectedVariant?.id,
        deviceModelId: selectedVariant?.device_model_id,
        deviceModelName: selectedVariant?.device_model_name,
        plugType: selectedPlugType || undefined,
      } as any,
      quantity,
    );

    navigate({ to: "/checkout" });
  }

  function changeImage(direction: "next" | "prev") {

    if (productImages.length < 2) return;

    const currentIndex = Math.max(

      0,

      productImages.findIndex((item: any) => item.image_url === activeImage),

    );

    const nextIndex =

      direction === "next"

        ? (currentIndex + 1) % productImages.length

        : (currentIndex - 1 + productImages.length) % productImages.length;

    setSelectedImage(productImages[nextIndex].image_url);

    trackProductInteraction("product_gallery_change", {
      product_id: String(product.id),
      product_name: product.name,
      interaction_type: direction,
      interaction_value: String(nextIndex + 1),
      gallery_image_index: nextIndex,
    });

  }

  return (
    <PayPalScriptProvider options={PRODUCT_PAYPAL_OPTIONS}>
    <main className="min-h-screen overflow-x-clip bg-white text-[#1D1D1F] lg:overflow-x-visible">


      {/* Breadcrumb */}

      <div className="mx-auto max-w-[1240px] px-5 pb-4 pt-5 md:px-8 lg:pt-7">

        <nav className="flex items-center gap-2 overflow-hidden text-[12px] text-[#6E6E73]">

          <Link to="/" className="shrink-0 hover:text-[#1D1D1F]">

            Home

          </Link>

          <span>/</span>

          <Link to="/shop" className="shrink-0 hover:text-[#1D1D1F]">

            Shop

          </Link>

          <span>/</span>

          <span className="truncate text-[#1D1D1F]">{product.name}</span>

        </nav>

      </div>

      {/* Product hero */}

      <section className="mx-auto w-full max-w-[1240px] px-0 pb-10 sm:px-4 md:px-8 lg:pb-16">

        <div className="flex flex-col gap-0 lg:grid lg:grid-cols-[minmax(0,1.08fr)_minmax(380px,0.92fr)] lg:items-start lg:gap-12 xl:gap-16">

          <div className="order-0 px-3 pb-3 pt-4 sm:px-2 lg:hidden">
              <div className="mb-2.5 flex items-center gap-2 text-[11px] text-[#6E6E73]">

                <span

                  className={`h-1.5 w-1.5 rounded-full ${

                    inStock ? "bg-[#34C759]" : "bg-[#FF3B30]"

                  }`}

                />

                {inStock ? "In stock" : "Out of stock"}

              </div>

              <h1 className="text-[26px] font-semibold leading-[1.12] tracking-[-0.035em] sm:text-[30px] lg:text-[36px]">

                {product.name}

              </h1>

              {productReviewSummary && (
                <a
  href="#product-reviews"
  onClick={(event) => {
    event.preventDefault();
    document.getElementById("product-reviews")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }}
  className="mt-1.5 inline-flex min-h-5 items-center gap-1.5 whitespace-nowrap text-[12px] leading-5 text-[#6E6E73] transition hover:text-[#1D1D1F]"
  aria-label={`Rated ${productReviewSummary.average.toFixed(1)} out of 5 from ${productReviewSummary.total} reviews. View reviews.`}
>
  <span className="tracking-[1px] text-[#00B67A]" aria-label="5 out of 5 stars">{"★★★★★"}</span>
  <span className="font-semibold text-[#1D1D1F]">
    {productReviewSummary.average.toFixed(1)}
  </span>
  <span>({productReviewSummary.total} reviews)</span>
</a>
              )}

              {product.short_description && (
                <div className="mt-2.5 max-w-[480px]">
                  <p
                    className={`text-[14px] leading-[1.45rem] text-[#6E6E73] ${
                      isShortDescriptionExpanded ? "" : "line-clamp-2"
                    }`}
                  >
                    {product.short_description}
                  </p>
                  {product.short_description.length > 105 && (
                    <button
                      type="button"
                      onClick={() => setIsShortDescriptionExpanded((value) => !value)}
                      aria-expanded={isShortDescriptionExpanded}
                      className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-[#1D1D1F] underline decoration-[#B8B8B8] underline-offset-2 transition hover:text-[#0071E3]"
                    >
                      {isShortDescriptionExpanded ? "Read less" : "Read more"}
                      <ChevronDown
                        size={13}
                        className={`transition-transform ${isShortDescriptionExpanded ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                </div>
              )}

          </div>

          {/* Gallery */}

          <div className="order-1 min-w-0 lg:col-start-1 lg:row-start-1">

            <div className="relative w-full overflow-hidden rounded-[18px] bg-white sm:rounded-[20px] lg:rounded-[26px]">

              {/* Mobile gallery frame follows the supplied 1086 × 1448 px artwork ratio (3:4). Desktop retains the square gallery frame. */}
              <div className="relative aspect-[3/4] w-full sm:aspect-[5/4] lg:aspect-square">

                {activeImage ? (

                  isActiveVideo ? (

                  <video

                      key={activeImage}

                      src={activeImage}

                      controls

                      playsInline

                      preload="metadata"

                      aria-label={`${product.name} video`}

                      className="absolute inset-0 block h-full w-full bg-white object-cover"

                    />

                  ) : (

                    <img

                      src={getImageUrl(activeImage, "large") || activeImage}

                      alt={product.name}

                      className="absolute inset-0 block h-full w-full object-contain object-center p-2 transition-transform duration-300 lg:object-cover lg:p-0"

                    />

                  )

                ) : (

                  <div className="flex h-full items-center justify-center text-sm text-[#86868B]">

                    No image available

                  </div>

                )}

              </div>

              {productImages.length > 0 && (
                <span className="absolute bottom-3 right-3 z-10 rounded-full bg-black/65 px-3 py-1.5 text-[10px] font-medium tabular-nums text-white backdrop-blur-sm lg:hidden">
                  {Math.max(0, productImages.findIndex((item: any) => item.image_url === activeImage)) + 1} / {productImages.length}
                </span>
              )}

              {productImages.length > 1 && (

                <>

                  <button

                    type="button"

                    onClick={() => changeImage("prev")}

                    aria-label="Previous image"

                    className="absolute left-4 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#1D1D1F] shadow-sm backdrop-blur transition hover:bg-white"

                  >

                    <ChevronLeft size={17} />

                  </button>

                  <button

                    type="button"

                    onClick={() => changeImage("next")}

                    aria-label="Next image"

                    className="absolute right-4 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#1D1D1F] shadow-sm backdrop-blur transition hover:bg-white"

                  >

                    <ChevronRight size={17} />

                  </button>

                </>

              )}

            </div>

            {productImages.length > 1 && (

              <div className="mt-3 w-full min-w-0 overflow-x-auto overflow-y-hidden pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">

                <div className="flex w-max min-w-full items-end gap-2">{productImages.map((image: any, index: number) => {

                  const isActive = activeImage === image.image_url;

                  return (

                    <button

                      key={`${image.id ?? index}-${image.image_url}`}

                      type="button"

                      onClick={() => {
                        setSelectedImage(image.image_url);

                        trackProductInteraction("product_gallery_change", {
                          product_id: String(product.id),
                          product_name: product.name,
                          interaction_type: "thumbnail_click",
                          interaction_value: String(index + 1),
                          gallery_image_index: index,
                        });
                      }}

                      aria-label={`View image ${index + 1}`}

                      aria-current={isActive ? "true" : undefined}

                      className={`group relative h-[44px] w-[44px] shrink-0 overflow-visible bg-transparent p-0 transition-all duration-200 ease-out focus-visible:outline-none sm:h-[52px] sm:w-[52px] ${

                        isActive

                          ? "scale-[1.06] opacity-100"

                          : "opacity-65 hover:scale-[1.05] hover:opacity-100"

                      }`}

                    >

                      {image?.image_type === "video" ||

                      /\.(mp4|webm)(?:$|[?#])/i.test(image.image_url) ? (

                        <span className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-lg bg-[#F5F5F7]">

                          <video

                            src={image.image_url}

                            preload="metadata"

                            muted

                            playsInline

                            aria-hidden="true"

                            className="h-full w-full object-contain"

                          />

                          <span className="absolute inset-0 flex items-center justify-center bg-black/[0.08]">

                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-[#1D1D1F] shadow-sm">

                              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">

                                <path d="M8 5v14l11-7z" />

                              </svg>

                            </span>

                          </span>

                        </span>

                      ) : (

                        <img

                          src={getImageUrl(image.image_url, "thumb") || image.image_url}

                          alt={`${product.name} ${index + 1}`}

                          className="h-full w-full object-contain bg-transparent p-0 transition-transform duration-200 ease-out group-hover:scale-[1.03]"

                        />

                      )}

                      {isActive && (

                        <span

                          aria-hidden="true"

                          className="absolute -bottom-[5px] left-1/2 h-[2px] w-4 -translate-x-1/2 rounded-full bg-[#0071E3]"

                        />

                      )}

                    </button>

                  );

                })}</div>

              </div>

            )}

          <div className="grid grid-cols-4 gap-1 border-b border-[#E8E8E8] px-2 py-3 sm:mx-0 sm:rounded-b-xl sm:bg-white" aria-label="Key product benefits">
            {usps.slice(0, 4).map((item: any) => {
              const UspIcon = PRODUCT_USP_ICON_MAP[String(item.icon ?? "").trim().toLowerCase() as keyof typeof PRODUCT_USP_ICON_MAP];
              return (
                <div key={item.id} className="flex min-w-0 flex-col items-center justify-start gap-1 text-center">
                  {UspIcon ? <UspIcon size={17} strokeWidth={1.7} className="text-[#252525]" aria-hidden="true" /> : <span className="h-[17px]" aria-hidden="true" />}
                  <span className="line-clamp-2 text-[10px] leading-4 text-[#555] sm:text-[11px]">{item.title}</span>
                </div>
              );
            })}
          </div>

          </div>

          {/* Product information */}

          <aside className="order-3 min-w-0 px-3 pt-4 sm:px-2 lg:col-start-2 lg:row-start-1 lg:px-0 lg:pt-0 lg:sticky lg:top-24">

            <div className="mx-auto max-w-[520px]">

              <div className="hidden lg:block mb-5">

              <div className="mb-2.5 flex items-center gap-2 text-[11px] text-[#6E6E73]">

                <span

                  className={`h-1.5 w-1.5 rounded-full ${

                    inStock ? "bg-[#34C759]" : "bg-[#FF3B30]"

                  }`}

                />

                {inStock ? "In stock" : "Out of stock"}

              </div>

              <h1 className="text-[26px] font-semibold leading-[1.12] tracking-[-0.035em] sm:text-[30px] lg:text-[36px]">

                {product.name}

              </h1>

              {productReviewSummary && (
                <a
  href="#product-reviews"
  onClick={(event) => {
    event.preventDefault();
    document.getElementById("product-reviews")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }}
  className="mt-1.5 inline-flex min-h-5 items-center gap-1.5 whitespace-nowrap text-[12px] leading-5 text-[#6E6E73] transition hover:text-[#1D1D1F]"
  aria-label={`Rated ${productReviewSummary.average.toFixed(1)} out of 5 from ${productReviewSummary.total} reviews. View reviews.`}
>
  <span className="tracking-[1px] text-[#00B67A]" aria-label="5 out of 5 stars">{"★★★★★"}</span>
  <span className="font-semibold text-[#1D1D1F]">
    {productReviewSummary.average.toFixed(1)}
  </span>
  <span>({productReviewSummary.total} reviews)</span>
</a>
              )}

              {product.short_description && (
                <div className="mt-2.5 max-w-[480px]">
                  <p
                    className={`text-[14px] leading-[1.45rem] text-[#6E6E73] ${
                      isShortDescriptionExpanded ? "" : "line-clamp-2"
                    }`}
                  >
                    {product.short_description}
                  </p>
                  {product.short_description.length > 105 && (
                    <button
                      type="button"
                      onClick={() => setIsShortDescriptionExpanded((value) => !value)}
                      aria-expanded={isShortDescriptionExpanded}
                      className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-[#1D1D1F] underline decoration-[#B8B8B8] underline-offset-2 transition hover:text-[#0071E3]"
                    >
                      {isShortDescriptionExpanded ? "Read less" : "Read more"}
                      <ChevronDown
                        size={13}
                        className={`transition-transform ${isShortDescriptionExpanded ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                </div>
              )}

                        </div>

              <div className="mt-2">

                <div className="flex flex-wrap items-baseline gap-2.5">

                  <span className="text-[26px] font-semibold tracking-[-0.025em]">

                    {formatProductPrice(price, safeCurrency)}

                  </span>

                  {hasDiscount && (

                    <>

                      <span className="text-[14px] text-[#86868B] line-through">

                        {formatProductPrice(comparePrice, safeCurrency)}

                      </span>

                      <span className="inline-flex items-center rounded-md bg-[#F1F1F1] px-2 py-1 text-[12px] font-semibold text-[#444444]">
  -{discountPercent}%
</span>

                    </>

                  )}

                </div>

                <p className="mt-1 text-[12px] text-[#86868B]">

                  Price includes VAT where applicable.

                </p>

                {selectedPlugType && (
                  <p className="mt-2 hidden lg:inline-flex border border-[#D8DDE5] px-3 py-1 text-[11px] font-medium text-[#303846]">
                    {selectedPlugType} Plug
                  </p>
                )}

              </div>

              {/* Premium compact color selector */}
              {product.product_colors?.length > 0 && (
                <div className="mt-4 min-w-0">
                  <div className="mb-2 flex min-w-0 items-center justify-between gap-3">
                    <span className="text-[12px] font-semibold tracking-[-0.01em] text-[#303036]">
                      Color
                    </span>
                    <span className="inline-flex min-h-[34px] min-w-[64px] shrink-0 items-center justify-center border border-[#D8DDE5] bg-white px-3 text-[11px] font-medium text-[#303846]">
                      {selectedColor?.name || "Choose a color"}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {product.product_colors.map((color: any) => {
                      const isSelected = selectedColor?.id === color.id;
                      return (
                        <button
                          key={color.id}
                          type="button"
                          title={color.name}
                          aria-label={`Select ${color.name} color`}
                          aria-pressed={isSelected}
                          onClick={() => handleColorChange(color)}
                          className={`group flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-none transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] focus-visible:ring-offset-2 ${
                            isSelected
                              ? "border border-[#252525] bg-white p-[3px] shadow-[0_0_0_1px_rgba(255,255,255,1)]"
                              : "border border-transparent bg-transparent p-[3px] hover:bg-[#F3F3F4]"
                          }`}
                        >
                          <span
                            className={`block h-full w-full rounded-none border ${
                              isSelected ? "border-black/10" : "border-black/[0.12] group-hover:border-black/20"
                            }`}
                            style={{ backgroundColor: color.hex || "#D2D2D7" }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Selectable plug type - displayed directly below Color */}
              {compatiblePlugTypes.length > 0 && (
                <div className="mt-4 min-w-0">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-[12px] font-semibold tracking-[-0.01em] text-[#303036]">
                      Plug type
                    </p>
                    <span className="inline-flex min-h-[34px] min-w-[88px] shrink-0 items-center justify-center border border-[#D8DDE5] bg-white px-3 text-[11px] font-medium text-[#303846]">
                      {selectedPlugType ? `${selectedPlugType} Plug` : "Choose a plug"}
                    </span>
                  </div>
                  <div className="grid w-full grid-cols-4 gap-2">
                    {compatiblePlugTypes.map((type: string) => {
                      const isSelected = selectedPlugType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setSelectedPlugType(type)}
                          aria-pressed={isSelected}
                          className={`inline-flex min-h-[40px] w-full min-w-0 items-center justify-center rounded-none border px-2 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] focus-visible:ring-offset-2 ${
                            isSelected
                              ? "border-[#B9DEC7] bg-[#EAF6EE] text-[#287A45] shadow-[inset_0_0_0_1px_rgba(40,122,69,0.04)]"
                              : "border-[#E5E5E7] bg-white text-[#45454B] hover:border-[#B9DEC7] hover:bg-[#F7FBF8]"
                          }`}
                        >
                          {type}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Compatible device models */}

              {compatibleModels.length > 0 && (

                <div className="mt-4 pt-0">

                  <label

                    htmlFor="compatible-model-select"

                    className="mb-2 block text-[14px] font-semibold leading-5 text-[#222222]"

                  >

                    Compatible model

                  </label>

                  <div

                    ref={modelSelectRef}

                    className="relative w-full"

                  >

                    <button

                      id="compatible-model-select"

                      type="button"

                      aria-haspopup="listbox"

                      aria-expanded={isModelSelectOpen}

                      aria-controls="compatible-model-options"

                      onClick={() => {

                        if (isModelSelectOpen) {

                          closeModelSelect();

                        } else {

                          openModelSelect();

                        }

                      }}

                      onKeyDown={handleModelKeyDown}

                      className={`flex h-12 w-full items-center justify-between gap-3 rounded-[10px] border bg-white px-3.5 text-left text-[13px] font-medium text-[#222222] outline-none transition-colors duration-150 touch-manipulation sm:h-[46px] sm:px-3.5 ${

                        isModelSelectOpen

                          ? "border-[#B8B8B8] ring-2 ring-[#111111]/[0.05]"

                          : "border-[#E2E2E2] hover:border-[#B8B8B8]"

                      } focus-visible:border-[#111111] focus-visible:ring-2 focus-visible:ring-[#111111]/10`}

                    >

                      <span className="min-w-0 flex-1 truncate">

                        {selectedModel || "Select model"}

                      </span>

                      <ChevronDown

                        size={16}

                        strokeWidth={1.9}

                        className={`shrink-0 text-[#666666] transition-transform duration-150 ${

                          isModelSelectOpen ? "rotate-180" : ""

                        }`}

                        aria-hidden="true"

                      />

                    </button>

                    {isModelSelectOpen && (

                      <div

                        id="compatible-model-options"

                        role="listbox"

                        aria-label="Compatible models"

                        className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-[280px] overflow-y-auto overscroll-contain rounded-[10px] border border-[#E2E2E2] bg-white p-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.07)]"

                      >

                        {compatibleModels.map((model, index) => {

                          const isSelected = selectedModel === model;

                          const isActive = activeModelIndex === index;

                          return (

                            <button

                              key={model}

                              type="button"

                              role="option"

                              aria-selected={isSelected}

                              onMouseEnter={() => setActiveModelIndex(index)}

                              onClick={() => handleModelSelect(model)}

                              className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[7px] px-3 py-2 text-left text-[13px] leading-5 transition-colors duration-100 touch-manipulation sm:min-h-[42px] sm:text-[14px] ${

                                isSelected

                                  ? "bg-[#F7F7F7] font-semibold text-[#222222]"

                                  : isActive

                                    ? "bg-[#F7F7F7] text-[#222222]"

                                    : "text-[#222222] hover:bg-[#F7F7F7]"

                              }`}

                            >

                              <span className="min-w-0 flex-1 truncate">

                                {model}

                              </span>

                              {isSelected && (

                                <Check

                                  size={15}

                                  strokeWidth={2}

                                  className="shrink-0 text-[#111111]"

                                  aria-hidden="true"

                                />

                              )}

                            </button>

                          );

                        })}

                      </div>

                    )}

                  </div>

                </div>

              )}

              {/* Quantity + checkout actions */}
              <div className="mt-4 space-y-2">
                <div className="flex min-w-0 items-center justify-end gap-2.5">
                  <div className="flex h-[34px] w-[96px] shrink-0 items-center justify-between rounded-full border border-[#D8D8D8] bg-white">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                      className="flex h-full w-8 items-center justify-center text-[#333] hover:bg-[#F5F5F5]"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="min-w-4 text-center text-[12px] font-medium tabular-nums">{quantity}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => setQuantity((value) => Math.min(Math.max(1, Number(selectedVariant?.stock ?? product.stock ?? 1)), value + 1))}
                      className="flex h-full w-8 items-center justify-center text-[#333] hover:bg-[#F5F5F5]"
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <button
                    ref={primaryAddToCartRef}
                    type="button"
                    onClick={addToCart}
                    disabled={!inStock}
                    className="flex h-[46px] min-w-0 w-full flex-1 items-center justify-center gap-2 rounded-full bg-[#111111] px-3 text-[13px] font-semibold text-white transition hover:bg-[#303030] disabled:cursor-not-allowed disabled:bg-[#A3A3A3]"
                  >
                    <span>Add to Cart</span>
                  </button>
                </div>

                <DirectPayPalCheckout
                  product={product}
                  quantity={quantity}
                  price={price}
                  image={product.image_url || productImages.find((item: any) => item?.image_url)?.image_url || activeImage || null}
                  colorId={selectedColor?.id}
                  colorName={selectedColor?.name}
                  colorHex={selectedColor?.hex}
                  variantId={selectedVariant?.id}
                  deviceModelId={selectedVariant?.device_model_id}
                  deviceModelName={selectedVariant?.device_model_name}
                  plugType={selectedPlugType || null}
                  disabled={!inStock}
                />

                <button
                  type="button"
                  onClick={buyNow}
                  disabled={!inStock}
                  className="mx-auto block w-fit text-center text-[13px] font-medium leading-5 text-[#444] underline underline-offset-2 transition hover:text-[#003087] disabled:cursor-not-allowed disabled:opacity-50 sm:text-[12px]"
                  aria-label="Continue to checkout to view more payment options"
                >
                  More payment options
                </button>

                {/* Mobile accepted-card artwork */}
                <div className="mt-2 flex w-full justify-center sm:hidden" aria-label="Accepted payment cards">
                  <img
                    src={allCardHome}
                    alt="Accepted payment methods: Visa, Mastercard, Discover, Diners Club and American Express"
                    className="h-auto w-[min(82%,260px)] max-w-[260px] object-contain"
                    loading="lazy"
                  />
                </div>

                {/* Accepted payment cards - crisp inline vector marks */}
                <div className="mt-2.5 hidden flex-wrap items-center justify-center gap-2.5 sm:flex" aria-label="Accepted payment cards">
                  {/* Visa */}
                  <svg viewBox="0 0 52 32" className="h-7 w-[46px] shrink-0" role="img" aria-label="Visa">
                    <rect x="0.5" y="0.5" width="51" height="31" rx="4" fill="#1434CB" stroke="#1434CB" />
                    <text x="26" y="21" textAnchor="middle" fill="#FFFFFF" fontFamily="Arial, Helvetica, sans-serif" fontSize="17" fontWeight="900" fontStyle="italic">VISA</text>
                  </svg>
                  {/* Mastercard */}
                  <svg viewBox="0 0 52 32" className="h-7 w-[46px] shrink-0" role="img" aria-label="Mastercard">
                    <rect x="0.5" y="0.5" width="51" height="31" rx="4" fill="#fff" stroke="#E5E7EB" />
                    <circle cx="22" cy="16" r="9" fill="#EB001B" />
                    <circle cx="30" cy="16" r="9" fill="#F79E1B" />
                    <path d="M26 8.06a9 9 0 0 1 0 15.88 9 9 0 0 1 0-15.88Z" fill="#FF5F00" />
                  </svg>
                  {/* Discover */}
                  <svg viewBox="0 0 62 32" className="h-7 w-[54px] shrink-0" role="img" aria-label="Discover">
                    <rect x="0.5" y="0.5" width="61" height="31" rx="4" fill="#fff" stroke="#E5E7EB" />
                    <text x="31" y="19" textAnchor="middle" fill="#222" fontFamily="Arial, Helvetica, sans-serif" fontSize="10" fontWeight="800">DISCOVER</text>
                    <path d="M25 22c8 0 15-2.5 21-7-3 7-11 11-21 11Z" fill="#F58220" />
                  </svg>
                  {/* Diners Club */}
                  <svg viewBox="0 0 52 32" className="h-7 w-[46px] shrink-0" role="img" aria-label="Diners Club">
                    <rect x="0.5" y="0.5" width="51" height="31" rx="4" fill="#fff" stroke="#E5E7EB" />
                    <circle cx="26" cy="16" r="10.5" fill="#fff" stroke="#0079BE" strokeWidth="2.5" />
                    <path d="M24 7.5v17a8.5 8.5 0 0 0 0-17Z" fill="#0079BE" />
                    <path d="M28 7.5v17a8.5 8.5 0 0 1 0-17Z" fill="#0079BE" />
                  </svg>
                  {/* American Express */}
                  <svg viewBox="0 0 52 32" className="h-7 w-[46px] shrink-0" role="img" aria-label="American Express">
                    <rect x="0.5" y="0.5" width="51" height="31" rx="4" fill="#2E77BC" stroke="#2466A3" />
                    <text x="26" y="13" textAnchor="middle" fill="#fff" fontFamily="Arial, Helvetica, sans-serif" fontSize="7" fontWeight="800">AMERICAN</text>
                    <text x="26" y="23" textAnchor="middle" fill="#fff" fontFamily="Arial, Helvetica, sans-serif" fontSize="10" fontWeight="900">EXPRESS</text>
                  </svg>
                </div>
              </div>

              {/* INFIBETTER - PREMIUM POLICY ACCORDION */}
              <section className="mt-5 w-full min-w-0" aria-label="Shopping policies">

                <div className="divide-y divide-[#EAEAEA] border-y border-[#EAEAEA]">

                  <details className="group">
                    <summary
                      onClick={() => {
                        window.dataLayer = window.dataLayer || [];
                        window.dataLayer.push({
                          event: "shop_confidence_click",
                          confidence_item: "tracked_delivery",
                          confidence_label: "Fast Worldwide Shipping",
                          page_type: "product",
                          product_name: product.name,
                          product_id: String(product.id),
                        });
                      }}
                      className="flex min-h-[62px] cursor-pointer list-none items-center justify-between gap-3 py-4 text-[13px] font-medium text-[#202124] marker:hidden"
                    >
                      <span className="flex items-center gap-3">
                        <Truck size={21} strokeWidth={1.7} />
                        Fast Worldwide Shipping
                      </span>
                      <span className="text-[21px] font-light leading-none transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <div className="pb-5 pl-9 pr-5 text-[12px] leading-[1.8] text-[#737373]">
                      <p>
                        We will ship orders within 24 to 72 business hours
                        (excluding pre-order items), except in the event of
                        force majeure or public holidays.
                      </p>
                      <p className="mt-2">
                        For more information, please see the{" "}
                        <Link
                          to="/shipping"
                          className="font-medium text-[#0071E3] underline underline-offset-2 hover:text-[#005BB5]"
                        >
                          Shipping Policy
                        </Link>.
                      </p>
                    </div>
                  </details>

                  <details className="group">
                    <summary
                      onClick={() => {
                        window.dataLayer = window.dataLayer || [];
                        window.dataLayer.push({
                          event: "shop_confidence_click",
                          confidence_item: "30_day_guarantee",
                          confidence_label: "30-Day Hassle-Free Returns",
                          page_type: "product",
                          product_name: product.name,
                          product_id: String(product.id),
                        });
                      }}
                      className="flex min-h-[62px] cursor-pointer list-none items-center justify-between gap-3 py-4 text-[13px] font-medium text-[#202124] marker:hidden"
                    >
                      <span className="flex items-center gap-3">
                        <RotateCcw size={21} strokeWidth={1.7} />
                        30-Day Hassle-Free Returns
                      </span>
                      <span className="text-[21px] font-light leading-none transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <div className="pb-5 pl-9 pr-5 text-[12px] leading-[1.8] text-[#737373]">
                      <p>
                        We accept returns up to 30 days after receipt of your order.
                      </p>
                      <p className="mt-4">
                        For more information, please see the{" "}
                        <Link
                          to="/refund-policy"
                          className="font-medium text-[#737373] underline underline-offset-2 hover:text-[#0071E3]"
                        >
                          Refund Policy
                        </Link>.
                      </p>
                    </div>
                  </details>

                  <details className="group">
                    <summary
                      onClick={() => {
                        window.dataLayer = window.dataLayer || [];
                        window.dataLayer.push({
                          event: "shop_confidence_click",
                          confidence_item: "one_year_warranty",
                          confidence_label: "1-Year Warranty Coverage",
                          page_type: "product",
                          product_name: product.name,
                          product_id: String(product.id),
                        });
                      }}
                      className="flex min-h-[62px] cursor-pointer list-none items-center justify-between gap-3 py-4 text-[13px] font-medium text-[#202124] marker:hidden"
                    >
                      <span className="flex items-center gap-3">
                        <ShieldCheck size={21} strokeWidth={1.7} />
                        1-Year Warranty Coverage
                      </span>
                      <span className="text-[21px] font-light leading-none transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <div className="pb-5 pl-9 pr-5 text-[12px] leading-[1.8] text-[#737373]">
                      <p>
                        We provide a straightforward, hassle-free warranty to save you some headaches.
                        If there is any quality problem with our products, please feel free to contact us at{" "}
                        <a
                          href="mailto:support@infibetter.com"
                          className="font-medium text-[#737373] underline underline-offset-2 hover:text-[#0071E3]"
                        >
                          support@infibetter.com
                        </a>{" "}
                        with your order receipt for confirmation.
                      </p>
                      <p className="mt-4">
                        For more details, you can view our{" "}
                        <Link
                          to="/warranty"
                          className="font-medium text-[#737373] underline underline-offset-2 hover:text-[#0071E3]"
                        >
                          Warranty Policy
                        </Link>.
                      </p>
                    </div>
                  </details>

                  <details className="group">
                    <summary
                      onClick={() => {
                        window.dataLayer = window.dataLayer || [];
                        window.dataLayer.push({
                          event: "shop_confidence_click",
                          confidence_item: "customer_support",
                          confidence_label: "Lifetime Customer Support",
                          page_type: "product",
                          product_name: product.name,
                          product_id: String(product.id),
                        });
                      }}
                      className="flex min-h-[62px] cursor-pointer list-none items-center justify-between gap-3 py-4 text-[13px] font-medium text-[#202124] marker:hidden"
                    >
                      <span className="flex items-center gap-3">
                        <Users size={21} strokeWidth={1.7} />
                        Lifetime Customer Support
                      </span>
                      <span className="text-[21px] font-light leading-none transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <div className="pb-5 pl-9 pr-5 text-[12px] leading-[1.8] text-[#737373]">
                      <p>
                        We are here to help whenever you need us. Whether you have questions about a product,
                        your order, or delivery, our support team is ready to assist.
                      </p>
                      <p className="mt-3">
                        Feel free to reach us at{" "}
                        <a
                          href="mailto:support@infibetter.com"
                          className="font-medium text-[#737373] underline underline-offset-2 hover:text-[#0071E3]"
                        >
                          support@infibetter.com
                        </a>.
                        Please include your order number so we can assist you faster.
                      </p>
                    </div>
                  </details>

                </div>



              </section>
              {/* Description */}

              {product.description && (

                <div className="mt-7 border-b border-[#D2D2D7] pb-5">

                  <button

                    type="button"

                    onClick={() => {
                      const nextOpen = !openSpecs;
                      setOpenSpecs(nextOpen);

                      if (nextOpen) {
                        trackProductInteraction("product_description_click", {
                          product_id: String(product.id),
                          product_name: product.name,
                          interaction_type: "description_open",
                          content_section: "product_description",
                        });
                      }
                    }}

                    className="flex w-full items-center justify-between text-left"

                  >

                    <span className="text-[14px] font-semibold">

                      Product description

                    </span>

                    <ChevronDown

                      size={17}

                      className={`transition-transform ${

                        openSpecs ? "rotate-180" : ""

                      }`}

                    />

                  </button>

                  {openSpecs && (

                    <div

                      className="prose prose-sm mt-4 max-w-none text-[13px] leading-6 text-[#6E6E73]"

                      dangerouslySetInnerHTML={{ __html: product.description }}

                    />

                  )}

                </div>

              )}

            </div>

          </aside>

        </div>

      </section>

            {/* Product video carousel â€” displayed above Lifestyle */}

      {productVideos.length > 0 && (

        <section id="product-videos" className="bg-white">

          <div className="mx-auto max-w-[1240px] px-5 pb-14 md:px-8 md:pb-20">

            <div className="mb-6 flex items-end justify-between gap-4">

              <div>

                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#86868B]">

                  WATCH

                </p>

                <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.03em] text-[#1D1D1F] sm:text-[28px]">

                  Product videos

                </h2>

                <p className="mt-2 text-[13px] text-[#6E6E73]">

                  See the details in motion.

                </p>

              </div>

              {productVideos.length > 1 && (

                <div className="hidden shrink-0 gap-2 sm:flex">

                  <button type="button" onClick={() => videoCarouselRef.current?.scrollBy({ left: -360, behavior: "smooth" })} aria-label="Scroll videos left" className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D2D2D7] bg-white text-[#1D1D1F] transition hover:bg-[#F5F5F7]">

                    <ChevronLeft size={18} />

                  </button>

                  <button type="button" onClick={() => videoCarouselRef.current?.scrollBy({ left: 360, behavior: "smooth" })} aria-label="Scroll videos right" className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D2D2D7] bg-white text-[#1D1D1F] transition hover:bg-[#F5F5F7]">

                    <ChevronRight size={18} />

                  </button>

                </div>

              )}

            </div>

            <div ref={videoCarouselRef} className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-smooth pb-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Product videos">

              {productVideos.map((video: any, index: number) => (

                <article key={`${video.id ?? index}-${video.image_url}`} className="w-[78vw] max-w-[340px] shrink-0 snap-start overflow-hidden rounded-[16px] bg-[#F5F5F7] ring-1 ring-black/[0.06] sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]">

                  <div className="relative aspect-[9/16] w-full overflow-hidden bg-[#E8E8EA]">

                    <video

                      src={video.image_url}

                      autoPlay

                      muted

                      loop

                      playsInline

                      preload="auto"

                      aria-label={`${product.name} product video ${index + 1}`}

                      className="h-full w-full object-contain"

/>

                    <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-white">Video {index + 1}</span>

                  </div>

                  <div className="p-4 sm:p-5">

                    <h3 className="text-[14px] font-semibold leading-5 text-[#1D1D1F]">{video.title || `${product.name} - Video ${index + 1}`}</h3>

                    <p className="mt-1 text-[12px] leading-5 text-[#6E6E73]">Discover the product from every angle.</p>

                  </div>

                </article>

              ))}

            </div>

            {productVideos.length > 1 && <p className="mt-2 text-center text-[11px] text-[#86868B] sm:hidden">Swipe to explore more videos</p>}

          </div>

        </section>

      )}

{/* Get the highlights — Desktop: Media Library > Lifestyle; Mobile: Mobile Gallery. */}
      {(desktopHighlightImages.length > 0 || mobileHighlightImages.length > 0) && (
        <section className="w-full overflow-hidden bg-white">
          <div className="mx-auto w-full max-w-[1234px]">
            <div className="px-6 pb-7 pt-14 sm:px-8 sm:pb-9 sm:pt-16 md:px-10 md:pb-10 md:pt-20">
              <h2
                className="text-[30px] font-semibold leading-[1.08] tracking-[-0.045em] text-[#1D1D1F] sm:text-[36px] md:text-[44px]"
                style={{
                  fontFamily:
                    '"SF Pro Display", "SF Pro", -apple-system, BlinkMacSystemFont, sans-serif',
                }}
              >
                Get the highlights.
              </h2>
            </div>

            <div
              ref={lifestyleGalleryRef}
              className="mx-auto flex w-full max-w-[1234px] flex-col gap-4 px-4 sm:gap-6 sm:px-6 md:gap-8 md:px-0"
            >
              <style>{`
                [data-lifestyle-scroll-zoom] {
                  transform: scale(var(--scroll-zoom-scale, 1));
                  transform-origin: center center;
                  will-change: transform;
                }
                @media (prefers-reduced-motion: reduce) {
                  [data-lifestyle-scroll-zoom] {
                    transform: none !important;
                    will-change: auto;
                  }
                }
              `}</style>

              {/* Mobile: swipeable gallery using only Admin Media Library > Lifestyle images. */}
              <div
                className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-3 md:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                onScroll={(event) => {
                  const container = event.currentTarget;
                  const firstCard = container.querySelector<HTMLElement>("article");
                  const cardStep = firstCard ? firstCard.getBoundingClientRect().width + 12 : 1;
                  setActiveHighlightIndex(
                    Math.min(
                      mobileHighlightImages.length - 1,
                      Math.max(0, Math.round(container.scrollLeft / cardStep)),
                    ),
                  );
                }}
              >
                {mobileHighlightImages.map((image: any, index: number) => (
                  <article
                    key={`mobile-real-life-${image.id ?? index}-${image.image_url}`}
                    className="relative aspect-[3/4] w-[92vw] max-w-[420px] shrink-0 snap-start overflow-hidden rounded-[20px] bg-[#F5F5F5]"
                  >
                    <img
                      src={image.image_url}
                      alt={`${product.name} highlight ${index + 1}`}
                      data-lifestyle-scroll-zoom
                      className="absolute inset-0 block h-full w-full max-w-none object-contain object-center"
                      loading="lazy"
                    />
                    <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-medium tabular-nums text-white">
                      {index + 1} / {mobileHighlightImages.length}
                    </span>
                  </article>
                ))}
              </div>

              {/* Mobile highlight pagination — synced with the swipe gallery. */}
              {mobileHighlightImages.length > 1 && (
                <div className="flex justify-center pb-2 md:hidden">
                  <div className="flex h-[44px] items-center justify-center gap-[12px] rounded-full bg-[#F0F0F4] px-[19px]">
                    {mobileHighlightImages.map((_: any, index: number) => (
                      <button
                        key={`highlight-page-${index}`}
                        type="button"
                        aria-label={`Go to highlight ${index + 1}`}
                        aria-current={activeHighlightIndex === index ? "true" : undefined}
                        onClick={() => {
                          const container = lifestyleGalleryRef.current?.querySelector<HTMLElement>(
                            ".snap-x.snap-mandatory",
                          );
                          const firstCard = container?.querySelector<HTMLElement>("article");
                          if (!container || !firstCard) return;
                          const cardStep = firstCard.getBoundingClientRect().width + 12;
                          container.scrollTo({ left: cardStep * index, behavior: "smooth" });
                          setActiveHighlightIndex(index);
                        }}
                        className={`h-[6px] shrink-0 rounded-full transition-all duration-200 ${
                          activeHighlightIndex === index
                            ? "w-[25px] bg-[#252525]"
                            : "w-[6px] bg-[#777777]/75"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Desktop: large editorial carousel with centered pagination controls. */}
              <div
                className="desktop-highlight-scroll hidden md:flex md:w-full md:gap-5 md:overflow-x-auto md:overscroll-x-contain md:snap-x md:snap-mandatory md:pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                style={{ scrollPaddingInline: "6vw" }}
                onScroll={(event) => {
                  const container = event.currentTarget;
                  const cards = Array.from(container.querySelectorAll<HTMLElement>("article"));
                  if (!cards.length) return;
                  const center = container.scrollLeft + container.clientWidth / 2;
                  let closestIndex = 0;
                  let closestDistance = Number.POSITIVE_INFINITY;
                  cards.forEach((card, index) => {
                    const cardCenter = card.offsetLeft + card.offsetWidth / 2;
                    const distance = Math.abs(cardCenter - center);
                    if (distance < closestDistance) {
                      closestDistance = distance;
                      closestIndex = index;
                    }
                  });
                  setActiveHighlightIndex(closestIndex);
                }}
              >
                <div className="shrink-0" aria-hidden="true" style={{ width: "6vw" }} />
                {desktopHighlightImages.map((image: any, index: number) => (
                  <article
                    key={`desktop-highlight-${image.id ?? index}-${image.image_url}`}
                    className="relative aspect-[1200/680] w-[88vw] min-w-[760px] max-w-[1200px] shrink-0 snap-center overflow-hidden rounded-[28px] bg-white"
                  >
                    <img
                      src={image.image_url}
                      alt={`${product.name} highlight ${index + 1}`}
                      data-lifestyle-scroll-zoom
                      className="absolute inset-0 block h-full w-full max-w-none object-cover object-center"
                      loading="lazy"
                    />
                    <span className="absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1.5 text-[11px] font-medium tabular-nums text-white">
                      {index + 1} / {desktopHighlightImages.length}
                    </span>
                  </article>
                ))}
                <div className="shrink-0" aria-hidden="true" style={{ width: "6vw" }} />
              </div>

              {/* Desktop pagination pill and play control, matching the reference layout. */}
              {desktopHighlightImages.length > 1 && (
                <div className="hidden md:flex items-center justify-center gap-4 pb-2 pt-2">
                  <div className="flex h-[56px] items-center justify-center gap-[14px] rounded-full bg-[#F0F0F4] px-[24px]">
                    {desktopHighlightImages.map((_: any, index: number) => (
                      <button
                        key={`desktop-highlight-page-${index}`}
                        type="button"
                        aria-label={`Go to highlight ${index + 1}`}
                        aria-current={activeHighlightIndex === index ? "true" : undefined}
                        onClick={() => {
                          const container = lifestyleGalleryRef.current?.querySelector<HTMLElement>(".desktop-highlight-scroll");
                          const cards = container ? Array.from(container.querySelectorAll<HTMLElement>("article")) : [];
                          const card = cards[index];
                          if (!container || !card) return;
                          container.scrollTo({ left: card.offsetLeft - container.offsetLeft, behavior: "smooth" });
                          setActiveHighlightIndex(index);
                        }}
                        className={`h-[8px] shrink-0 rounded-full transition-all duration-200 ${
                          activeHighlightIndex === index ? "w-[48px] bg-[#6E6E73]" : "w-[8px] bg-[#777777]/75"
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-label={isDesktopHighlightPlaying ? "Pause highlights" : "Play highlights"}
                    onClick={() => setIsDesktopHighlightPlaying((playing) => !playing)}
                    className="flex h-[56px] w-[56px] items-center justify-center rounded-full bg-[#F0F0F4] text-[#1D1D1F] transition-colors hover:bg-[#E5E5EA]"
                  >
                    {isDesktopHighlightPlaying ? (
                      <span className="flex items-center gap-[4px]" aria-hidden="true">
                        <span className="h-[16px] w-[4px] rounded-sm bg-current" />
                        <span className="h-[16px] w-[4px] rounded-sm bg-current" />
                      </span>
                    ) : (
                      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px] fill-current" aria-hidden="true">
                        <path d="M5 3.8c0-.8.9-1.3 1.6-.9l10 6.1c.7.4.7 1.5 0 1.9l-10 6.1c-.7.4-1.6-.1-1.6-.9V3.8Z" />
                      </svg>
                    )}
                  </button>
                </div>
              )}

            </div>
          </div>
        </section>
      )}

      {/* BRAND STORY — independent R2 images with editable HTML copy from Admin. */}
      {brandStoryImages.length > 0 && (
        <section className="w-full overflow-hidden bg-white">
          <div className="mx-auto w-full max-w-[1100px]">
            {/* First Brand Story image: full width above the copy. */}
            <div className="relative w-full overflow-hidden">
              <img
                src={brandStoryImages[0].image_url}
                alt={`${product.name} Brand Story`}
                className="block h-auto w-full object-contain object-center"
                loading="lazy"
              />
            </div>

            {/* Editable HTML copy, centered between the two images. */}
            <div className="mx-auto max-w-[650px] px-6 py-9 text-center sm:py-14 md:py-16">
              <h2
                className="mx-auto max-w-[560px] text-[36px] font-semibold leading-[1.02] tracking-[-0.055em] text-[#1D1D1F] sm:text-[48px] md:text-[56px]"
                style={{ fontFamily: '"SF Pro Display", "SF Pro", -apple-system, BlinkMacSystemFont, sans-serif' }}
              >
                {product.brand_story_headline || "Power your everyday."}
              </h2>
              <p className="mx-auto mt-4 max-w-[500px] whitespace-pre-line text-[14px] font-medium leading-[1.55] text-[#424245] sm:mt-5 sm:text-[17px]">
                {product.brand_story_description || `Meet ${product.name} — thoughtfully designed to make staying powered simpler, wherever the day takes you.`}
              </p>
              {product.brand_story_button_text && product.brand_story_button_url && (
                <a
                  href={product.brand_story_button_url}
                  className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-full border border-[#777] px-6 text-[13px] font-medium text-[#252525] transition-colors hover:bg-[#252525] hover:text-white sm:mt-6"
                >
                  {product.brand_story_button_text}
                </a>
              )}
            </div>

            {/* Second image: full width directly below the CTA. */}
            {brandStoryImages.slice(1).map((image: any, index: number) => (
              <div
                key={`brand-story-bottom-${image.id ?? index}`}
                className="relative w-full overflow-hidden"
              >
                <img
                  src={image.image_url}
                  alt={`${product.name} Brand Story detail ${index + 2}`}
                  className="block h-auto w-full object-contain object-center"
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAKE A CLOSER LOOK — selecting a feature swaps the main image in place. */}
      {closerLookData.image_url && closerLookData.features.length > 0 && (
        <section className="bg-white px-4 py-10 md:hidden">
          <div className="mx-auto max-w-[560px]">
            <h2 className="text-[27px] font-semibold leading-[1.08] tracking-[-0.045em] text-[#252525]">Take a Closer Look.</h2>
            <p className="mt-2 text-[12px] leading-5 text-[#777]">Tap a feature to explore the details.</p>
            {(() => {
              const activeFeature = activeCloserLookIndex >= 0
                ? closerLookData.features[activeCloserLookIndex]
                : null;
              const displayedImage = activeFeature?.image_url || closerLookData.image_url;
              return (
                <>
                  <div className="relative mt-4 flex h-[370px] w-full items-center justify-center overflow-hidden bg-white">
                    <img
                      key={displayedImage}
                      src={displayedImage}
                      alt={activeFeature?.title || `${product.name} detailed view`}
                      className="block h-[92%] w-[88%] object-contain object-center transition-opacity duration-300"
                      loading="lazy"
                    />
                    {closerLookData.features.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Previous feature"
                          onClick={() => setActiveCloserLookIndex((current) =>
                            current <= 0 ? closerLookData.features.length - 1 : current - 1
                          )}
                          className="absolute left-0 top-1/2 z-10 grid h-9 w-7 -translate-y-1/2 place-items-center rounded-r-full border border-[#E5E5E5] bg-white/90 text-[#252525] shadow-sm transition active:scale-95"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Next feature"
                          onClick={() => setActiveCloserLookIndex((current) =>
                            current < 0 || current >= closerLookData.features.length - 1 ? 0 : current + 1
                          )}
                          className="absolute right-0 top-1/2 z-10 grid h-9 w-7 -translate-y-1/2 place-items-center rounded-l-full border border-[#E5E5E5] bg-white/90 text-[#252525] shadow-sm transition active:scale-95"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}
                  </div>
                  {activeFeature?.description && (
                    <div className="mt-3 rounded-2xl border border-[#EAEAEA] bg-white px-4 py-3 shadow-sm">
                      <h3 className="text-[13px] font-semibold leading-snug text-[#252525]">
                        {activeFeature.title || `Feature ${activeCloserLookIndex + 1}`}
                      </h3>
                      <p className="mt-1 whitespace-pre-line text-[11px] leading-[1.55] text-[#555]">
                        {activeFeature.description}
                      </p>
                    </div>
                  )}
                  <div className="-mx-4 mt-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {closerLookData.features.map((feature: any, index: number) => {
                      const isActive = activeCloserLookIndex === index;
                      return (
                        <button
                          key={feature.id}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => setActiveCloserLookIndex(isActive ? -1 : index)}
                          className={`inline-flex min-h-12 shrink-0 snap-start items-center gap-2 rounded-full px-4 text-[12px] font-medium transition-colors ${isActive ? "bg-[#252525] text-white" : "bg-[#F1F1F3] text-[#252525] active:bg-[#E5E5E7]"}`}
                        >
                          <span className={`grid h-5 w-5 place-items-center rounded-full border text-[15px] leading-none ${isActive ? "border-white/80" : "border-[#777]"}`}>{isActive ? "−" : "+"}</span>
                          <span>{feature.title || `Feature ${index + 1}`}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>
        </section>
      )}


      {/* TAKE A CLOSER LOOK — desktop only. Mobile implementation above is intentionally untouched. */}
      {closerLookData.image_url && closerLookData.features.length > 0 && (
        <section className="hidden w-full bg-white py-14 md:block lg:py-20">
          <div className="mx-auto w-full max-w-[1180px] px-8">
            <div className="mb-8">
              <h2 className="text-[38px] font-semibold leading-[1.05] tracking-[-0.05em] text-[#252525] lg:text-[44px]">
                Take a Closer Look.
              </h2>
            </div>
            {(() => {
              const activeFeature = activeCloserLookIndex >= 0
                ? closerLookData.features[activeCloserLookIndex]
                : null;
              const displayedImage = activeFeature?.image_url || closerLookData.image_url;

              return (
                <div className="grid min-h-[560px] w-full grid-cols-[minmax(0,1.35fr)_minmax(340px,0.85fr)] overflow-hidden rounded-[22px] bg-white lg:min-h-[610px]">
                  {/* LEFT: product image */}
                  <div className="relative min-h-[560px] overflow-hidden bg-white lg:min-h-[610px]">
                    <img
                      key={displayedImage}
                      src={displayedImage}
                      alt={activeFeature?.title || `${product.name} detailed view`}
                      className="absolute inset-0 h-full w-full object-contain object-center transition-opacity duration-300"
                      loading="lazy"
                    />
                  </div>

                  {/* RIGHT: feature titles and expandable descriptions */}
                  <div className="relative z-10 flex flex-col justify-center gap-3 bg-[#F4F4F6] px-8 py-10 lg:px-12">
                    {closerLookData.features.map((feature: any, index: number) => {
                      const isActive = activeCloserLookIndex === index;
                      return (
                        <div key={feature.id || index} className="w-full">
                          <button
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => setActiveCloserLookIndex(isActive ? -1 : index)}
                            className={`flex min-h-[48px] w-fit max-w-full items-center gap-3 rounded-full px-5 py-3 text-left text-[15px] font-medium shadow-sm transition-colors ${
                              isActive
                                ? "bg-white text-[#252525]"
                                : "bg-white/65 text-[#252525] hover:bg-white"
                            }`}
                          >
                            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-[#777] text-[15px] leading-none">
                              {isActive ? "−" : "+"}
                            </span>
                            <span>{feature.title || `Feature ${index + 1}`}</span>
                          </button>

                          {isActive && feature.description && (
                            <div className="ml-9 mt-3 max-w-[420px] rounded-[22px] border border-white/60 bg-white/80 px-5 py-4 text-[#252525] shadow-sm backdrop-blur-xl">
                              <p className="whitespace-pre-line text-[14px] leading-[1.6]">
                                {feature.description}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* PERFORMANCE — content and images are managed independently from Admin. */}
      {(performanceContent.headline || performanceContent.description || performanceContent.items.length > 0) && (
        <section className="w-full overflow-hidden bg-white py-12 sm:py-16 md:py-20">
          <div className="mx-auto w-full max-w-[1100px] px-5 sm:px-8">
            <header className="mx-auto max-w-[760px]">
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#777]">
                {performanceContent.eyebrow}
              </p>
              {performanceContent.headline && (
                <h2 className="mt-3 max-w-[680px] text-[36px] font-semibold leading-[1.02] tracking-[-0.055em] text-[#1D1D1F] sm:text-[48px] md:text-[58px]">
                  {performanceContent.headline}
                </h2>
              )}
              {performanceContent.description && (
                <p className="mt-4 max-w-[620px] whitespace-pre-line text-[15px] font-medium leading-[1.55] text-[#424245] sm:text-[18px]">
                  {performanceContent.description}
                </p>
              )}
            </header>

            {performanceContent.items.length > 0 && (
              <div className="mt-9 space-y-14 sm:mt-12 sm:space-y-20">
                {performanceContent.items.map((item: any, index: number) => {
                  const reverse = index % 2 === 1;
                  return (
                    <article
                      key={item.id}
                      className={`grid items-center gap-6 sm:gap-9 md:grid-cols-2 ${reverse ? "md:[&>div:first-child]:order-2" : ""}`}
                    >
                      <div className="min-w-0 px-1 sm:px-2">
                        {item.eyebrow && (
                          <p className="text-[12px] font-semibold tracking-[0.02em] text-[#777]">
                            {item.eyebrow}
                          </p>
                        )}
                        {item.headline && (
                          <h3 className="mt-2 text-[28px] font-semibold leading-[1.06] tracking-[-0.045em] text-[#1D1D1F] sm:text-[36px]">
                            {item.headline}
                          </h3>
                        )}
                        {item.description && (
                          <p className="mt-3 whitespace-pre-line text-[14px] leading-[1.6] text-[#424245] sm:text-[16px]">
                            {item.description}
                          </p>
                        )}
                      </div>
                      {item.image_url && (
                        <div className="min-w-0 overflow-hidden bg-transparent">
                          <img
                            src={item.image_url}
                            alt={`${product.name} ${item.headline || `performance highlight ${index + 1}`}`}
                            className="block h-auto max-h-[560px] w-full object-contain object-center"
                            loading="lazy"
                          />
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

{/* DESKTOP SPECS + INCLUDED IN THE BOX */}
      <section className="hidden border-y border-[#ECEEF1] bg-white py-10 lg:block lg:py-14">
        <div className="mx-auto max-w-[1600px] px-5 xl:px-[18px]">
          <h2 className="mb-8 text-[38px] font-semibold leading-none tracking-[-0.045em] text-black">
            Specs
          </h2>

          <div className="grid grid-cols-[minmax(0,2.08fr)_minmax(330px,0.96fr)] items-start gap-[60px]">
            <div className="min-w-0 bg-[#F4F4F4] px-8 py-7 xl:px-[34px]">
              <div className="mb-8 flex items-center justify-between">
                <h3 className="text-[17px] font-medium tracking-[-0.02em] text-black">
                  Product Specifications
                </h3>
                <button
                  type="button"
                  onClick={() => setIsProductSpecsOpen((current) => !current)}
                  aria-label={isProductSpecsOpen ? "Close product specifications" : "Show product specifications"}
                  aria-expanded={isProductSpecsOpen}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[27px] leading-none text-black transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30"
                >
                  {isProductSpecsOpen ? "×" : "+"}
                </button>
              </div>

              {isProductSpecsOpen && (() => {
                const specItems = [
                  ...specs.map((spec: any) => ({
                    id: spec.id,
                    label: spec.label,
                    value: spec.value,
                  })),
                  ...(product.material ? [{ id: "material", label: "Material", value: product.material }] : []),
                  ...(product.dimensions ? [{ id: "dimensions", label: "Dimensions", value: product.dimensions }] : []),
                  ...(product.color ? [{ id: "color", label: "Color", value: product.color }] : []),
                  ...(product.light_source ? [{ id: "light_source", label: "Light source", value: product.light_source }] : []),
                  ...(product.power_source ? [{ id: "power_source", label: "Power source", value: product.power_source }] : []),
                  ...(product.warranty ? [{ id: "warranty", label: "Warranty", value: product.warranty }] : []),
                ];
                return specItems.length ? (
                  <div className="grid grid-cols-2 gap-x-12 gap-y-10">
                    {specItems.map((item: any) => (
                      <div key={item.id} className="min-w-0">
                        <h4 className="mb-2 text-[15px] font-medium leading-6 text-black">
                          {item.label}
                        </h4>
                        <p className="whitespace-pre-line break-words text-[14px] leading-[1.65] text-[#171717]">
                          {String(item.value ?? "").split(/\\r?\\n/).map((line: string, index: number) => (
                            <span key={index} className="block">{line.trim().startsWith("-") ? line : `- ${line}`}</span>
                          ))}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-neutral-500">No technical specifications have been added for this product yet.</p>
                );
              })()}
            </div>

            <aside className="relative min-w-0 bg-[#F8F8F8] px-7 pb-8 pt-9">
              <div className="absolute left-1/2 top-0 h-[70px] w-[224px] -translate-x-1/2 -translate-y-full rounded-t-[18px] bg-black">
                <div className="absolute left-1/2 top-[29px] h-[18px] w-[114px] -translate-x-1/2 rounded-full bg-white" />
                <div className="absolute left-1/2 top-[19px] h-[21px] w-[21px] -translate-x-1/2 rounded-full bg-white" />
              </div>
              <h3 className="mb-9 text-center text-[27px] font-medium leading-tight tracking-[-0.04em] text-black">
                Included in the Box
              </h3>

              {includedInBox.length ? (
                <div className="mx-auto flex w-full max-w-[360px] flex-wrap justify-center gap-x-5 gap-y-8">
                  {includedInBox.map((item: any, index: number) => (
                    <div key={`${item.id ?? item.name ?? item.title}-${index}`} className="flex min-w-0 flex-col items-center text-center">
                      <div className="mb-3 flex h-[96px] w-[96px] items-center justify-center overflow-hidden rounded-full bg-white">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.name || item.title || "Included item"} className="h-full w-full object-contain p-3" loading="lazy" />
                        ) : (
                          <Package size={32} strokeWidth={1.35} className="text-[#777]" />
                        )}
                      </div>
                      <p className="max-w-[130px] whitespace-pre-line text-[12px] leading-[1.55] text-[#222]">
                        {Number(item.quantity ?? 1)} x {item.name || item.title}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-8 text-center text-[13px] text-neutral-400">No items have been added yet.</p>
              )}
            </aside>
          </div>
        </div>
      </section>

      {/* MOBILE PRODUCT SPECIFICATIONS */}
      <section className="bg-white px-4 py-8 sm:px-6 lg:hidden">
        <div className="mx-auto w-full max-w-[560px]">
          <h2 className="mb-4 text-[22px] font-semibold leading-tight tracking-[-0.035em] text-black">
            Specs
          </h2>

          <div className="min-w-0 bg-[#F4F4F4] px-4 py-5 sm:px-5">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-[14px] font-medium tracking-[-0.02em] text-black">
                Product Specifications
              </h3>
              <button
                type="button"
                onClick={() => setIsProductSpecsOpen((current) => !current)}
                aria-label={isProductSpecsOpen ? "Close product specifications" : "Show product specifications"}
                aria-expanded={isProductSpecsOpen}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[27px] leading-none text-black transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30"
              >
                {isProductSpecsOpen ? "×" : "+"}
              </button>
            </div>

            {isProductSpecsOpen && (() => {
              const mobileSpecItems = [
                ...specs.map((spec: any) => ({
                  id: spec.id,
                  label: spec.label,
                  value: spec.value,
                })),
                ...(product.material ? [{ id: "material", label: "Material", value: product.material }] : []),
                ...(product.dimensions ? [{ id: "dimensions", label: "Dimensions", value: product.dimensions }] : []),
                ...(product.color ? [{ id: "color", label: "Color", value: product.color }] : []),
                ...(product.light_source ? [{ id: "light_source", label: "Light source", value: product.light_source }] : []),
                ...(product.power_source ? [{ id: "power_source", label: "Power source", value: product.power_source }] : []),
                ...(product.warranty ? [{ id: "warranty", label: "Warranty", value: product.warranty }] : []),
              ];

              return mobileSpecItems.length ? (
                <div className="grid grid-cols-1 gap-y-4">
                  {mobileSpecItems.map((item: any) => (
                    <div key={`mobile-${item.id}`} className="min-w-0 border-b border-[#E5E5E5] pb-3 last:border-b-0 last:pb-0">
                      <h4 className="mb-1 text-[12px] font-semibold leading-5 text-black">
                        {item.label}
                      </h4>
                      <p className="whitespace-pre-line break-words text-[12px] leading-[1.65] text-[#303030]">
                        {String(item.value ?? "").split(/\\r?\\n/).map((line: string, index: number) => (
                          <span key={index} className="block">
                            {line.trim().startsWith("-") ? line : `- ${line}`}
                          </span>
                        ))}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[12px] leading-5 text-neutral-500">
                  No technical specifications have been added for this product yet.
                </p>
              );
            })()}
          </div>
        </div>
      </section>

      {/* MOBILE INCLUDED IN THE BOX — placed after product specifications */}
      {includedInBox.length > 0 && (
        <section className="bg-white px-4 py-8 sm:px-6 lg:hidden">
          <div className="mx-auto w-full max-w-[560px]">
            <div className="relative mx-auto h-[34px] w-[176px] rounded-t-[16px] bg-black" aria-hidden="true">
              <span className="absolute left-1/2 top-[19px] h-[13px] w-[92px] -translate-x-1/2 rounded-full bg-white" />
              <span className="absolute left-1/2 top-[12px] h-[16px] w-[16px] -translate-x-1/2 rounded-full bg-white" />
            </div>
            <div className="bg-[#F7F7F8] px-5 pb-8 pt-6 sm:px-7">
              <h2 className="mb-7 text-center text-[22px] font-medium leading-tight tracking-[-0.035em] text-black">
                Included in the Box
              </h2>
              <div className="mx-auto flex w-full flex-wrap justify-center gap-x-6 gap-y-7">
                {includedInBox.map((item: any, index: number) => (
                  <div
                    key={`${item.id ?? item.name ?? item.title}-${index}`}
                    className="flex min-w-0 max-w-[150px] flex-col items-center text-center"
                  >
                    <div className="mb-3 flex h-[96px] w-[96px] items-center justify-center overflow-hidden rounded-full bg-white">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name || item.title || "Included item"}
                          className="h-full w-full object-contain p-3"
                          loading="lazy"
                        />
                      ) : (
                        <Package size={32} strokeWidth={1.35} className="text-[#777]" />
                      )}
                    </div>
                    <p className="max-w-[140px] whitespace-pre-line text-[12px] font-semibold leading-[1.55] text-[#222]">
                      {Number(item.quantity ?? 1)} x {item.name || item.title}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* US WAREHOUSE NETWORK — markers are placed directly on the US map */}
      <section className="bg-white px-3 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mx-auto w-full max-w-[1080px]">
          <div className="mb-6 text-center">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#777]">
              US FULFILLMENT NETWORK
            </p>
            <h2 className="text-[25px] font-semibold leading-tight tracking-[-0.04em] text-black sm:text-[30px]">
              Our US Warehouses
            </h2>
            <p className="mx-auto mt-2 max-w-[520px] text-[13px] leading-6 text-[#666]">
              Two warehouse locations across the United States.
            </p>
          </div>

          <div className="mx-auto w-full max-w-[1120px] overflow-hidden">
            <svg
              viewBox="0 0 1078 750"
              role="img"
              aria-labelledby="us-warehouse-map-title"
              className="relative -ml-[15%] block h-auto w-[130%] max-w-none sm:-ml-[6%] sm:w-[112%]"
              xmlns="http://www.w3.org/2000/svg"
            >
              <title id="us-warehouse-map-title">INFIBETTER warehouse locations in Texas and Virginia</title>
              <g fill="#C8C8C8" stroke="#FFFFFF" strokeWidth="4.5" strokeLinejoin="round">
                <path d="M 755.0,580.0 L 757.0,586.0 L 772.0,585.0 L 787.0,588.0 L 798.0,593.0 L 804.0,598.0 L 825.0,588.0 L 830.0,588.0 L 856.0,600.0 L 865.0,609.0 L 870.0,638.0 L 885.0,666.0 L 892.0,672.0 L 897.0,679.0 L 900.0,687.0 L 905.0,691.0 L 911.0,692.0 L 914.0,695.0 L 920.0,707.0 L 931.0,704.0 L 935.0,705.0 L 936.0,678.0 L 932.0,668.0 L 929.0,654.0 L 913.0,623.0 L 912.0,612.0 L 903.0,604.0 L 892.0,590.0 L 886.0,579.0 L 880.0,562.0 L 873.0,563.0 L 875.0,570.0 L 874.0,577.0 L 871.0,577.0 L 862.0,570.0 L 810.0,578.0 L 807.0,575.0 L 806.0,571.0 L 802.0,570.0 Z" />
<path d="M 606.0,541.0 L 606.0,560.0 L 615.0,572.0 L 619.0,584.0 L 617.0,622.0 L 632.0,620.0 L 652.0,625.0 L 651.0,620.0 L 653.0,618.0 L 657.0,618.0 L 670.0,622.0 L 674.0,626.0 L 675.0,630.0 L 685.0,633.0 L 685.0,631.0 L 690.0,627.0 L 698.0,630.0 L 699.0,624.0 L 703.0,621.0 L 707.0,621.0 L 717.0,629.0 L 709.0,622.0 L 712.0,610.0 L 707.0,612.0 L 702.0,610.0 L 689.0,611.0 L 686.0,608.0 L 688.0,601.0 L 691.0,598.0 L 701.0,598.0 L 699.0,586.0 L 674.0,588.0 L 658.0,587.0 L 657.0,575.0 L 668.0,557.0 L 667.0,548.0 L 662.0,536.0 Z" />
<path d="M 718.0,474.0 L 680.0,479.0 L 666.0,507.0 L 666.0,533.0 L 673.0,549.0 L 673.0,559.0 L 663.0,574.0 L 663.0,583.0 L 701.0,580.0 L 704.0,583.0 L 707.0,596.0 L 716.0,594.0 L 728.0,594.0 L 723.0,576.0 L 721.0,562.0 L 721.0,530.0 L 718.0,508.0 Z" />
<path d="M 774.0,465.0 L 762.0,466.0 L 723.0,474.0 L 723.0,501.0 L 727.0,537.0 L 726.0,556.0 L 728.0,573.0 L 733.0,593.0 L 737.0,592.0 L 738.0,586.0 L 740.0,584.0 L 743.0,584.0 L 746.0,589.0 L 752.0,588.0 L 748.0,580.0 L 748.0,578.0 L 752.0,575.0 L 803.0,565.0 L 799.0,556.0 L 799.0,531.0 L 790.0,515.0 Z" />
<path d="M 779.0,464.0 L 795.0,513.0 L 804.0,529.0 L 804.0,554.0 L 809.0,563.0 L 811.0,571.0 L 815.0,572.0 L 860.0,564.0 L 869.0,568.0 L 868.0,559.0 L 870.0,557.0 L 880.0,557.0 L 880.0,542.0 L 885.0,527.0 L 880.0,522.0 L 871.0,498.0 L 847.0,481.0 L 834.0,469.0 L 826.0,465.0 L 822.0,461.0 L 824.0,454.0 Z" />
<path d="M 412.0,454.0 L 411.0,573.0 L 408.0,575.0 L 333.0,575.0 L 333.0,577.0 L 342.0,583.0 L 348.0,589.0 L 348.0,592.0 L 367.0,611.0 L 374.0,626.0 L 375.0,634.0 L 401.0,652.0 L 404.0,650.0 L 412.0,635.0 L 422.0,627.0 L 428.0,629.0 L 447.0,630.0 L 450.0,633.0 L 450.0,635.0 L 462.0,646.0 L 488.0,684.0 L 492.0,695.0 L 492.0,703.0 L 500.0,719.0 L 529.0,731.0 L 540.0,732.0 L 543.0,729.0 L 534.0,713.0 L 534.0,698.0 L 538.0,686.0 L 543.0,677.0 L 556.0,663.0 L 581.0,647.0 L 597.0,631.0 L 612.0,623.0 L 613.0,581.0 L 610.0,574.0 L 603.0,566.0 L 600.0,558.0 L 601.0,526.0 L 590.0,525.0 L 578.0,518.0 L 564.0,519.0 L 547.0,525.0 L 542.0,518.0 L 537.0,522.0 L 533.0,523.0 L 520.0,523.0 L 509.0,516.0 L 495.0,516.0 L 491.0,514.0 L 487.0,509.0 L 483.0,510.0 L 476.0,507.0 L 470.0,501.0 L 470.0,454.0 Z" />
<path d="M 833.0,450.0 L 828.0,459.0 L 839.0,466.0 L 847.0,474.0 L 876.0,496.0 L 883.0,516.0 L 887.0,522.0 L 902.0,501.0 L 917.0,486.0 L 918.0,474.0 L 925.0,461.0 L 903.0,441.0 L 882.0,445.0 L 875.0,443.0 L 873.0,441.0 L 858.0,440.0 L 848.0,442.0 Z" />
<path d="M 674.0,439.0 L 600.0,448.0 L 588.0,451.0 L 594.0,490.0 L 594.0,519.0 L 605.0,521.0 L 606.0,535.0 L 661.0,530.0 L 661.0,505.0 L 677.0,473.0 L 683.0,454.0 L 683.0,451.0 L 673.0,451.0 L 671.0,449.0 Z" />
<path d="M 589.0,518.0 L 588.0,485.0 L 584.0,464.0 L 581.0,433.0 L 553.0,436.0 L 467.0,441.0 L 436.0,441.0 L 429.0,439.0 L 412.0,439.0 L 412.0,448.0 L 472.0,448.0 L 475.0,451.0 L 475.0,499.0 L 483.0,504.0 L 491.0,504.0 L 493.0,509.0 L 495.0,510.0 L 512.0,511.0 L 519.0,517.0 L 534.0,517.0 L 539.0,513.0 L 543.0,512.0 L 546.0,514.0 L 548.0,519.0 L 550.0,519.0 L 561.0,514.0 L 576.0,512.0 Z" />
<path d="M 288.0,433.0 L 279.0,583.0 L 291.0,584.0 L 291.0,579.0 L 295.0,575.0 L 327.0,575.0 L 328.0,571.0 L 331.0,569.0 L 406.0,570.0 L 406.0,438.0 Z" />
<path d="M 186.0,421.0 L 184.0,437.0 L 178.0,446.0 L 172.0,447.0 L 167.0,472.0 L 172.0,480.0 L 172.0,486.0 L 176.0,491.0 L 176.0,495.0 L 163.0,508.0 L 164.0,513.0 L 158.0,518.0 L 159.0,526.0 L 161.0,526.0 L 164.0,529.0 L 164.0,532.0 L 156.0,540.0 L 228.0,580.0 L 273.0,583.0 L 276.0,551.0 L 282.0,433.0 Z" />
<path d="M 844.0,404.0 L 810.0,413.0 L 693.0,433.0 L 689.0,453.0 L 682.0,473.0 L 718.0,469.0 L 769.0,459.0 L 800.0,454.0 L 802.0,444.0 L 828.0,422.0 L 842.0,413.0 Z" />
<path d="M 977.0,389.0 L 973.0,382.0 L 964.0,374.0 L 851.0,402.0 L 846.0,417.0 L 829.0,428.0 L 807.0,446.0 L 805.0,453.0 L 826.0,448.0 L 839.0,440.0 L 852.0,435.0 L 873.0,435.0 L 880.0,439.0 L 887.0,439.0 L 903.0,435.0 L 908.0,438.0 L 927.0,456.0 L 930.0,454.0 L 940.0,456.0 L 943.0,443.0 L 949.0,433.0 L 959.0,425.0 L 966.0,423.0 L 978.0,408.0 L 979.0,400.0 Z" />
<path d="M 568.0,355.0 L 552.0,354.0 L 498.0,358.0 L 433.0,360.0 L 433.0,435.0 L 478.0,435.0 L 580.0,428.0 L 576.0,374.0 L 573.0,374.0 L 570.0,370.0 L 567.0,359.0 Z" />
<path d="M 835.0,378.0 L 819.0,359.0 L 812.0,353.0 L 792.0,356.0 L 777.0,351.0 L 773.0,356.0 L 767.0,360.0 L 768.0,365.0 L 766.0,370.0 L 755.0,383.0 L 747.0,382.0 L 735.0,393.0 L 722.0,395.0 L 710.0,407.0 L 714.0,413.0 L 714.0,416.0 L 699.0,419.0 L 695.0,427.0 L 805.0,408.0 Z" />
<path d="M 961.0,369.0 L 945.0,354.0 L 933.0,354.0 L 922.0,351.0 L 911.0,346.0 L 903.0,338.0 L 901.0,338.0 L 878.0,353.0 L 873.0,374.0 L 869.0,378.0 L 852.0,387.0 L 838.0,382.0 L 815.0,405.0 Z" />
<path d="M 558.0,337.0 L 568.0,349.0 L 573.0,350.0 L 576.0,354.0 L 573.0,358.0 L 575.0,368.0 L 581.0,371.0 L 585.0,426.0 L 588.0,444.0 L 679.0,433.0 L 681.0,435.0 L 681.0,438.0 L 678.0,443.0 L 678.0,446.0 L 685.0,445.0 L 688.0,430.0 L 692.0,420.0 L 686.0,413.0 L 682.0,403.0 L 665.0,387.0 L 664.0,381.0 L 669.0,374.0 L 664.0,372.0 L 657.0,372.0 L 641.0,356.0 L 639.0,352.0 L 637.0,335.0 L 633.0,330.0 L 630.0,329.0 L 595.0,334.0 Z" />
<path d="M 297.0,322.0 L 289.0,411.0 L 289.0,428.0 L 338.0,429.0 L 426.0,434.0 L 428.0,433.0 L 427.0,329.0 L 383.0,329.0 Z" />
<path d="M 915.0,319.0 L 907.0,334.0 L 913.0,341.0 L 932.0,348.0 L 946.0,349.0 L 947.0,339.0 L 942.0,331.0 Z" />
<path d="M 909.0,319.0 L 892.0,323.0 L 886.0,323.0 L 880.0,319.0 L 877.0,307.0 L 859.0,312.0 L 854.0,312.0 L 852.0,307.0 L 849.0,320.0 L 837.0,328.0 L 837.0,334.0 L 835.0,337.0 L 830.0,338.0 L 830.0,351.0 L 824.0,358.0 L 841.0,377.0 L 851.0,381.0 L 868.0,372.0 L 873.0,351.0 L 878.0,346.0 L 903.0,331.0 Z" />
<path d="M 939.0,290.0 L 883.0,305.0 L 885.0,317.0 L 892.0,317.0 L 915.0,312.0 L 940.0,324.0 Z" />
<path d="M 946.0,287.0 L 946.0,325.0 L 952.0,323.0 L 958.0,328.0 L 960.0,333.0 L 961.0,344.0 L 961.0,338.0 L 965.0,331.0 L 964.0,311.0 L 952.0,300.0 L 948.0,288.0 Z" />
<path d="M 204.0,283.0 L 187.0,415.0 L 283.0,427.0 L 291.0,322.0 L 256.0,319.0 L 253.0,316.0 L 256.0,291.0 Z" />
<path d="M 763.0,280.0 L 725.0,285.0 L 715.0,290.0 L 719.0,324.0 L 718.0,357.0 L 721.0,362.0 L 718.0,391.0 L 734.0,387.0 L 746.0,376.0 L 754.0,377.0 L 762.0,366.0 L 763.0,356.0 L 772.0,350.0 Z" />
<path d="M 396.0,276.0 L 395.0,323.0 L 431.0,324.0 L 433.0,327.0 L 433.0,354.0 L 484.0,353.0 L 560.0,348.0 L 554.0,342.0 L 549.0,334.0 L 549.0,318.0 L 543.0,307.0 L 536.0,287.0 L 530.0,286.0 L 528.0,282.0 L 515.0,278.0 L 511.0,278.0 L 506.0,282.0 L 503.0,282.0 L 494.0,274.0 L 397.0,274.0 Z" />
<path d="M 699.0,270.0 L 655.0,278.0 L 660.0,288.0 L 659.0,300.0 L 656.0,303.0 L 648.0,307.0 L 648.0,318.0 L 642.0,334.0 L 645.0,352.0 L 656.0,362.0 L 658.0,366.0 L 664.0,366.0 L 674.0,371.0 L 675.0,374.0 L 670.0,384.0 L 686.0,399.0 L 690.0,409.0 L 695.0,415.0 L 706.0,411.0 L 703.0,406.0 L 703.0,402.0 L 713.0,390.0 L 715.0,362.0 L 712.0,355.0 L 714.0,330.0 L 710.0,288.0 L 701.0,276.0 Z" />
<path d="M 92.0,261.0 L 74.0,339.0 L 163.0,465.0 L 168.0,443.0 L 172.0,440.0 L 175.0,441.0 L 179.0,434.0 L 198.0,282.0 Z" />
<path d="M 840.0,257.0 L 837.0,258.0 L 826.0,269.0 L 803.0,280.0 L 796.0,279.0 L 790.0,276.0 L 768.0,279.0 L 776.0,342.0 L 778.0,345.0 L 789.0,350.0 L 800.0,350.0 L 812.0,347.0 L 819.0,353.0 L 824.0,351.0 L 824.0,336.0 L 828.0,332.0 L 832.0,332.0 L 832.0,326.0 L 845.0,316.0 L 848.0,302.0 L 848.0,285.0 Z" />
<path d="M 631.0,252.0 L 536.0,261.0 L 539.0,266.0 L 540.0,273.0 L 534.0,281.0 L 539.0,282.0 L 543.0,289.0 L 549.0,307.0 L 554.0,316.0 L 555.0,332.0 L 624.0,324.0 L 633.0,324.0 L 638.0,329.0 L 643.0,315.0 L 642.0,306.0 L 645.0,302.0 L 654.0,298.0 L 655.0,290.0 L 647.0,277.0 L 636.0,269.0 Z" />
<path d="M 961.0,240.0 L 954.0,241.0 L 951.0,257.0 L 963.0,265.0 L 962.0,270.0 L 953.0,283.0 L 957.0,297.0 L 966.0,293.0 L 969.0,294.0 L 972.0,282.0 L 973.0,258.0 L 968.0,258.0 L 965.0,255.0 L 968.0,241.0 Z" />
<path d="M 12.0,236.0 L 12.0,253.0 L 0.0,272.0 L 0.0,281.0 L 5.0,298.0 L 4.0,329.0 L 19.0,364.0 L 19.0,376.0 L 27.0,383.0 L 29.0,388.0 L 24.0,403.0 L 40.0,447.0 L 39.0,461.0 L 42.0,463.0 L 47.0,463.0 L 56.0,466.0 L 66.0,478.0 L 71.0,481.0 L 77.0,481.0 L 80.0,483.0 L 89.0,496.0 L 105.0,528.0 L 155.0,533.0 L 157.0,531.0 L 153.0,525.0 L 153.0,516.0 L 158.0,511.0 L 159.0,504.0 L 170.0,493.0 L 167.0,488.0 L 167.0,482.0 L 162.0,473.0 L 69.0,341.0 L 69.0,334.0 L 86.0,260.0 Z" />
<path d="M 1001.0,230.0 L 991.0,234.0 L 979.0,243.0 L 976.0,248.0 L 991.0,241.0 L 999.0,234.0 Z" />
<path d="M 949.0,238.0 L 940.0,230.0 L 935.0,230.0 L 855.0,249.0 L 852.0,245.0 L 844.0,254.0 L 853.0,283.0 L 857.0,306.0 L 940.0,284.0 L 948.0,280.0 L 957.0,268.0 L 946.0,259.0 Z" />
<path d="M 271.0,210.0 L 259.0,313.0 L 324.0,319.0 L 390.0,323.0 L 392.0,218.0 Z" />
<path d="M 989.0,208.0 L 975.0,213.0 L 980.0,229.0 L 995.0,220.0 Z" />
<path d="M 998.0,204.0 L 994.0,207.0 L 1000.0,218.0 L 1003.0,216.0 L 1001.0,204.0 Z" />
<path d="M 399.0,197.0 L 397.0,268.0 L 494.0,268.0 L 497.0,269.0 L 504.0,276.0 L 511.0,272.0 L 515.0,272.0 L 530.0,277.0 L 535.0,271.0 L 529.0,260.0 L 529.0,257.0 L 535.0,254.0 L 528.0,209.0 L 524.0,203.0 L 524.0,197.0 Z" />
<path d="M 1026.0,195.0 L 1014.0,188.0 L 1010.0,184.0 L 1013.0,174.0 L 1009.0,172.0 L 984.0,185.0 L 979.0,190.0 L 972.0,190.0 L 973.0,207.0 L 974.0,208.0 L 1001.0,197.0 L 1013.0,200.0 L 1018.0,197.0 Z" />
<path d="M 749.0,172.0 L 745.0,172.0 L 741.0,175.0 L 741.0,182.0 L 737.0,185.0 L 738.0,194.0 L 732.0,198.0 L 729.0,195.0 L 724.0,203.0 L 724.0,214.0 L 722.0,220.0 L 726.0,232.0 L 727.0,241.0 L 733.0,256.0 L 733.0,264.0 L 727.0,279.0 L 785.0,271.0 L 791.0,254.0 L 791.0,244.0 L 794.0,240.0 L 797.0,240.0 L 796.0,233.0 L 785.0,213.0 L 779.0,216.0 L 772.0,225.0 L 769.0,226.0 L 765.0,223.0 L 765.0,216.0 L 771.0,198.0 L 771.0,190.0 L 767.0,182.0 Z" />
<path d="M 612.0,168.0 L 612.0,182.0 L 601.0,193.0 L 606.0,197.0 L 606.0,215.0 L 634.0,240.0 L 640.0,265.0 L 650.0,273.0 L 655.0,273.0 L 698.0,264.0 L 695.0,221.0 L 698.0,207.0 L 694.0,215.0 L 690.0,214.0 L 686.0,209.0 L 686.0,205.0 L 689.0,198.0 L 687.0,183.0 L 685.0,181.0 L 666.0,176.0 L 654.0,175.0 L 642.0,171.0 L 638.0,168.0 L 633.0,167.0 L 629.0,163.0 L 629.0,161.0 Z" />
<path d="M 946.0,132.0 L 920.0,144.0 L 905.0,169.0 L 909.0,172.0 L 910.0,182.0 L 912.0,186.0 L 898.0,200.0 L 879.0,204.0 L 862.0,211.0 L 868.0,219.0 L 868.0,223.0 L 858.0,236.0 L 858.0,243.0 L 935.0,224.0 L 941.0,224.0 L 953.0,234.0 L 971.0,236.0 L 975.0,233.0 L 968.0,209.0 L 966.0,186.0 Z" />
<path d="M 47.0,124.0 L 31.0,173.0 L 16.0,203.0 L 14.0,209.0 L 14.0,220.0 L 10.0,229.0 L 91.0,256.0 L 143.0,266.0 L 149.0,236.0 L 156.0,216.0 L 156.0,211.0 L 153.0,207.0 L 153.0,199.0 L 154.0,196.0 L 162.0,189.0 L 171.0,172.0 L 166.0,160.0 L 160.0,160.0 L 141.0,154.0 L 104.0,153.0 L 77.0,146.0 L 67.0,147.0 L 63.0,144.0 L 63.0,133.0 L 60.0,127.0 Z" />
<path d="M 977.0,119.0 L 952.0,130.0 L 971.0,184.0 L 978.0,184.0 L 976.0,173.0 L 976.0,161.0 L 971.0,145.0 L 971.0,139.0 L 978.0,132.0 Z" />
<path d="M 985.0,111.0 L 982.0,111.0 L 981.0,113.0 L 983.0,120.0 L 983.0,135.0 L 976.0,142.0 L 981.0,158.0 L 983.0,180.0 L 1007.0,167.0 Z" />
<path d="M 403.0,110.0 L 399.0,191.0 L 527.0,191.0 L 527.0,174.0 L 522.0,161.0 L 513.0,111.0 Z" />
<path d="M 518.0,111.0 L 525.0,142.0 L 528.0,163.0 L 533.0,176.0 L 533.0,194.0 L 529.0,201.0 L 533.0,207.0 L 540.0,255.0 L 629.0,247.0 L 630.0,244.0 L 601.0,217.0 L 600.0,199.0 L 596.0,196.0 L 595.0,192.0 L 607.0,180.0 L 607.0,162.0 L 625.0,141.0 L 641.0,127.0 L 621.0,126.0 L 615.0,129.0 L 606.0,124.0 L 594.0,126.0 L 583.0,120.0 L 574.0,121.0 L 568.0,119.0 L 561.0,114.0 L 554.0,99.0 L 553.0,106.0 L 549.0,110.0 Z" />
<path d="M 201.0,83.0 L 198.0,101.0 L 198.0,109.0 L 201.0,122.0 L 213.0,147.0 L 217.0,148.0 L 221.0,154.0 L 220.0,161.0 L 214.0,172.0 L 213.0,177.0 L 218.0,175.0 L 223.0,179.0 L 226.0,187.0 L 227.0,198.0 L 232.0,205.0 L 232.0,212.0 L 265.0,212.0 L 265.0,207.0 L 268.0,204.0 L 390.0,213.0 L 393.0,212.0 L 397.0,109.0 L 355.0,107.0 L 288.0,100.0 L 244.0,93.0 Z" />
<path d="M 185.0,79.0 L 174.0,124.0 L 170.0,157.0 L 177.0,172.0 L 167.0,191.0 L 159.0,199.0 L 158.0,205.0 L 162.0,211.0 L 162.0,215.0 L 154.0,238.0 L 149.0,267.0 L 204.0,278.0 L 257.0,285.0 L 265.0,218.0 L 248.0,219.0 L 244.0,217.0 L 229.0,217.0 L 226.0,213.0 L 226.0,205.0 L 222.0,200.0 L 219.0,183.0 L 216.0,181.0 L 209.0,186.0 L 206.0,183.0 L 209.0,170.0 L 215.0,159.0 L 215.0,154.0 L 211.0,153.0 L 208.0,149.0 L 196.0,124.0 L 192.0,106.0 L 195.0,82.0 Z" />
<path d="M 52.0,58.0 L 52.0,102.0 L 49.0,118.0 L 61.0,121.0 L 65.0,125.0 L 69.0,134.0 L 69.0,141.0 L 82.0,141.0 L 93.0,145.0 L 110.0,148.0 L 140.0,148.0 L 160.0,154.0 L 165.0,154.0 L 169.0,122.0 L 179.0,77.0 L 96.0,55.0 L 90.0,52.0 L 89.0,53.0 L 92.0,62.0 L 91.0,73.0 L 88.0,75.0 L 78.0,74.0 L 70.0,71.0 Z" />
<path d="M 1006.0,36.0 L 1001.0,41.0 L 995.0,42.0 L 991.0,63.0 L 993.0,86.0 L 988.0,106.0 L 1009.0,157.0 L 1011.0,143.0 L 1016.0,133.0 L 1024.0,124.0 L 1027.0,109.0 L 1031.0,107.0 L 1035.0,113.0 L 1051.0,92.0 L 1051.0,87.0 L 1048.0,82.0 L 1044.0,82.0 L 1041.0,79.0 L 1040.0,73.0 L 1035.0,74.0 L 1031.0,70.0 L 1018.0,41.0 L 1015.0,38.0 Z" />
              </g>
              <g>
                <circle cx="580" cy="558" r="27" fill="#E53935" opacity="0.16" />
                <circle cx="580" cy="558" r="13" fill="#E53935" stroke="#FFFFFF" strokeWidth="4" />
                <path d="M580 539 L580 518" stroke="#E53935" strokeWidth="3" />
                <rect x="505" y="482" width="150" height="38" rx="6" fill="#FFFFFF" stroke="#E5E5E5" strokeWidth="1.5" />
                <text x="580" y="507" textAnchor="middle" fontSize="19" fontWeight="700" fill="#252525">TEXAS</text>

                <circle cx="872" cy="390" r="27" fill="#E53935" opacity="0.16" />
                <circle cx="872" cy="390" r="13" fill="#E53935" stroke="#FFFFFF" strokeWidth="4" />
                <path d="M872 371 L872 350" stroke="#E53935" strokeWidth="3" />
                <rect x="796" y="314" width="152" height="38" rx="6" fill="#FFFFFF" stroke="#E5E5E5" strokeWidth="1.5" />
                <text x="872" y="339" textAnchor="middle" fontSize="18" fontWeight="700" fill="#252525">VIRGINIA</text>
              </g>
            </svg>
          </div>

          <div className="mx-auto mt-5 grid w-full max-w-[720px] grid-cols-1 gap-3">
            <div className="flex items-center gap-3 border border-[#E8E8E8] bg-white px-4 py-3">
              <span className="h-3 w-3 shrink-0 rounded-full bg-[#E53935]" />
              <div className="min-w-0">
                <p className="text-[12px] font-semibold tracking-[0.02em] text-black">TEXAS WAREHOUSE</p>
                <p className="mt-0.5 text-[12px] leading-5 text-[#777]">Spring, TX 77373, USA</p>
              </div>
            </div>
            <div className="flex items-center gap-3 border border-[#E8E8E8] bg-white px-4 py-3">
              <span className="h-3 w-3 shrink-0 rounded-full bg-[#E53935]" />
              <div className="min-w-0">
                <p className="text-[12px] font-semibold tracking-[0.02em] text-black">VIRGINIA WAREHOUSE</p>
                <p className="mt-0.5 text-[12px] leading-5 text-[#777]">Sterling, VA 20166, USA</p>
              </div>
            </div>
          </div>
        </div>
      </section>

{/* FAQ / Product information */}

      <section className="border-y border-[#ECEEF1] bg-white">

        <div className="mx-auto max-w-[1240px] px-4 py-9 sm:px-5 md:px-8 md:py-16 lg:py-[76px]">

          <div className="mx-auto grid w-full max-w-[1088px] grid-cols-1 gap-12 lg:grid-cols-[1.12fr_0.88fr] lg:gap-[clamp(64px,12vw,192px)]">

            <div className="min-w-0">
              <h2 className="mb-5 text-[25px] font-semibold leading-tight tracking-[-0.04em] text-[#17191C] sm:mb-7 sm:text-[32px]">FAQs</h2>

            <div className="border-t border-[#E5E5E5] bg-transparent">
              {productFaqs.length > 0 ? (
                productFaqs.map((item: any, faqIndex: number) => {
                  const itemOpen = openProductFaq === item.id;
                  return (
                    <div
                      key={item.id}
                      className={faqIndex < productFaqs.length - 1 ? "border-b border-[#E5E5E5]" : ""}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const nextOpen = openProductFaq !== item.id;
                          setOpenProductFaq((value) => value === item.id ? null : item.id);
                          if (nextOpen) {
                            trackProductInteraction("faq_expand", {
                              product_id: String(product.id),
                              product_name: product.name,
                              interaction_type: "product_faq",
                              interaction_value: item.question,
                            });
                          }
                        }}
                        aria-expanded={itemOpen}
                        className="flex min-h-[68px] w-full items-center gap-4 py-4 text-left"
                      >
                        <span className="min-w-0 flex-1 text-[15px] font-medium leading-[1.4] tracking-[-0.02em] text-[#17191C] sm:text-[16px]">
                          {item.question}
                        </span>
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center text-[#333]">
                          <Plus size={17} strokeWidth={1.5} className={`transition-transform duration-200 ${itemOpen ? "rotate-45" : ""}`} />
                        </span>
                      </button>
                      {itemOpen && (
                        <div className="pb-5 pr-10">
                          <p className="whitespace-pre-line text-[13px] leading-6 text-[#6E6E73]">
                            {item.answer}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <p className="py-5 text-[13px] leading-6 text-[#6E6E73]">
                  No FAQs have been added for this product yet.
                </p>
              )}
            </div>
            </div>

            <div className="min-w-0 lg:pt-0 lg:max-w-[323px]">
              <h3 className="text-[20px] font-semibold leading-tight tracking-[-0.035em] text-[#17191C] sm:text-[22px]">Didn’t find your answer?</h3>
              <p className="mt-1 text-[11px] text-[#858585]">Don’t hesitate to contact us</p>

              <form onSubmit={handleProductContactSubmit} className="mt-8 space-y-[18px]">
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(event) => setContactName(event.target.value)}
                  placeholder="Name"
                  aria-label="Name"
                  className="h-[47px] w-full border-0 bg-[#F4F4F4] px-5 text-[11px] text-[#222] outline-none transition placeholder:text-[#858585] focus:bg-[#EEEEEE] focus:ring-1 focus:ring-[#D5D5D5]"
                />
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(event) => setContactEmail(event.target.value)}
                  placeholder="Email"
                  aria-label="Email"
                  className="h-[47px] w-full border-0 bg-[#F4F4F4] px-5 text-[11px] text-[#222] outline-none transition placeholder:text-[#858585] focus:bg-[#EEEEEE] focus:ring-1 focus:ring-[#D5D5D5]"
                />
                <textarea
                  required
                  rows={4}
                  value={contactMessage}
                  onChange={(event) => setContactMessage(event.target.value)}
                  placeholder="Message"
                  aria-label="Message"
                  className="min-h-[96px] w-full resize-y border-0 bg-[#F4F4F4] px-5 py-4 text-[11px] text-[#222] outline-none transition placeholder:text-[#858585] focus:bg-[#EEEEEE] focus:ring-1 focus:ring-[#D5D5D5]"
                />
                <button
                  type="submit"
                  disabled={contactSubmitting}
                  className="inline-flex h-[44px] min-w-[144px] items-center justify-center bg-[#171717] px-7 text-[10px] font-semibold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#777] focus-visible:ring-offset-2"
                >
                  {contactSubmitting ? "Sending..." : "Send message"}
                </button>
              </form>
            </div>

          </div>

        </div>

      </section>

      {/* Product Reviews */}

      <div id="product-reviews" className="scroll-mt-24">
        <ProductReviews productId={product.id} />
      </div>

      {/* Related */}

      {related.length > 0 && (

        <section className="border-t border-[#D2D2D7] bg-white">

          <div className="mx-auto max-w-[1240px] px-5 py-14 md:px-8 lg:py-16">

            <div className="flex items-end justify-between gap-6">

              <div>

                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6E6E73]">

                  You may also like

                </p>

                <h2 className="mt-2 text-[28px] font-semibold tracking-[-0.03em]">

                  Complete your setup.

                </h2>

              </div>

              <Link

                to="/shop"

                className="hidden text-[13px] font-medium text-[#0071E3] sm:block"

              >

                View all →

              </Link>

            </div>

            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">

              {related.map((item: any) => {

                const relatedPrice = Number(item.price) || 0;

                return (

                  <Link

                    key={item.id}

                    to="/products/$slug"

                    params={{ slug: item.slug }}
                    onClick={() => {
                      trackProductInteraction("related_product_click", {
                        product_id: String(product.id),
                        product_name: product.name,
                        interaction_type: "related_product",
                        interaction_value: String(item.name),
                      });
                    }}

                    className="group min-w-0"

                  >

                    <div className="aspect-square w-full overflow-hidden rounded-[18px] bg-[#F5F5F7]">

                      {item.image_url ? (

                        <img

                          src={getImageUrl(item.image_url, "card") || item.image_url}

                          alt={item.name}

                          className="h-full w-full object-contain p-0 transition-transform duration-500 group-hover:scale-[1.03]"

                        />

                      ) : (

                        <div className="flex h-full items-center justify-center text-xs text-[#86868B]">

                          No image

                        </div>

                      )}

                    </div>

                    <h3 className="mt-3 line-clamp-2 text-[13px] font-semibold leading-5">

                      {item.name}

                    </h3>

                    <p className="mt-1 text-[13px] text-[#424245]">

                      {formatProductPrice(relatedPrice, safeCurrency)}

                    </p>

                  </Link>

                );

              })}

            </div>

          </div>

        </section>

      )}

      {showStickyAddToCart && inStock && (
        <div className="fixed inset-x-0 bottom-0 z-[90] w-full md:hidden">
          <div className="w-full rounded-t-[20px] border-t border-[#E5E7EB] bg-white/96 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_rgba(15,23,42,0.12)] backdrop-blur-2xl">
            <div className="mx-auto grid min-h-[78px] w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 px-3.5 py-2.5">
              <div className="min-w-0">
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="min-w-0 truncate text-[10px] font-semibold leading-4 tracking-[-0.01em] text-[#252525]">
                    {product.name}
                  </p>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EAF8F2] px-1.5 py-0.5 text-[8px] font-semibold leading-3 text-[#008F61]">
                    <Truck size={10} strokeWidth={2} />
                    Free ship
                  </span>
                </div>

                <div className="mt-1 flex min-w-0 items-center gap-1.5 whitespace-nowrap">
                  <p className={`text-[17px] font-bold leading-5 tracking-[-0.04em] text-[#000000]`}>
                    {formatProductPrice(price, safeCurrency)}
                  </p>
                  {hasDiscount && (
                    <>
                      <p className="text-[9px] font-medium leading-4 text-[#9299A3] line-through">
                        {formatProductPrice(comparePrice, safeCurrency)}
                      </p>
                      <span className="rounded-md bg-[#E53935] px-1.5 py-0.5 text-[8px] font-bold leading-3 text-white">
                        -{discountPercent}%
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="w-[170px] min-w-0">
                <DirectPayPalCheckout
                  product={product}
                  quantity={quantity}
                  price={price}
                  image={product.image_url || productImages.find((item: any) => item?.image_url)?.image_url || activeImage || null}
                  colorId={selectedColor?.id}
                  colorName={selectedColor?.name}
                  colorHex={selectedColor?.hex}
                  variantId={selectedVariant?.id}
                  deviceModelId={selectedVariant?.device_model_id}
                  deviceModelName={selectedVariant?.device_model_name}
                  plugType={selectedPlugType || null}
                  disabled={!inStock}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTrustInfo && (
        <div
          className="
            fixed inset-0 z-[120]
            flex items-end justify-center
            bg-[#101828]/50
            p-0 backdrop-blur-[4px]
            sm:items-center sm:p-5
          "
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setActiveTrustInfo(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="trust-info-title"
            className="
              relative flex max-h-[85dvh] w-full max-w-[460px]
              flex-col overflow-hidden
              rounded-t-[26px] border border-white/80
              bg-[#FFFEFC]
              shadow-[0_24px_80px_rgba(0,0,0,0.24)]
              animate-in slide-in-from-bottom-4 duration-200
              sm:max-h-[min(620px,86dvh)]
              sm:rounded-[24px]
              sm:animate-in sm:zoom-in-[0.98]
            "
          >
            <div className="shrink-0 border-b border-[#EEECE7] px-5 pb-5 pt-5 sm:px-7 sm:pt-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] border border-[#E9EDF2] bg-gradient-to-br from-white to-[#EEF2F7] text-[#34465D] shadow-[0_2px_8px_rgba(25,40,60,0.06)]">
                    <activeTrustInfo.icon size={22} strokeWidth={1.7} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase tracking-[0.19em] text-[#A0A5AD]">
                      INFIBETTER Â· SHOP WITH CONFIDENCE
                    </p>
                    <h2
                      id="trust-info-title"
                      className="mt-1 text-[18px] font-semibold leading-tight tracking-[-0.035em] text-[#1D1D1F] sm:text-[20px]"
                    >
                      {activeTrustInfo.title === "30-day returns"
                        ? "30-Day Replacement Guarantee"
                        : activeTrustInfo.title === "Customer support"
                          ? "We're Here to Help"
                          : activeTrustInfo.title}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTrustInfo(null)}
                  aria-label="Close information"
                  className="
                    grid h-9 w-9 shrink-0 place-items-center
                    rounded-full border border-[#ECEAE5]
                    bg-white text-[#737780]
                    transition-colors
                    hover:bg-[#F3F2EF] hover:text-[#1D1D1F]
                    focus-visible:outline-none focus-visible:ring-2
                    focus-visible:ring-[#0071E3] focus-visible:ring-offset-2
                  "
                >
                  <X size={17} strokeWidth={1.8} />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7 sm:py-6">
              {activeTrustInfo.title === "Tracked delivery" ? (
                <div className="space-y-5">
                  <div className="rounded-[14px] border border-[#ECEEF1] bg-white px-4 py-3.5">
                    <p className="text-[13px] leading-[1.85] text-[#626873]">
                      Orders are generally processed within{" "}
                      <strong className="font-semibold text-[#252A32]">1â€“2 business days</strong>{" "}
                      before dispatch. Once your order is on its way, tracking details are sent so you can follow its journey.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex min-h-[112px] flex-col rounded-[14px] border border-[#E5EAF0] bg-[#F7F8FA] p-4">
                      <p className="text-[9px] font-bold uppercase leading-4 tracking-[0.16em] text-[#9299A3]">Processing time</p>
                      <p className="mt-3 text-[22px] font-semibold leading-[1.15] tracking-[-0.025em] text-[#252A32]">1â€“2 days</p>
                      <p className="mt-2 text-[11px] leading-[1.5] text-[#858C96]">Before dispatch</p>
                    </div>
                    <div className="flex min-h-[112px] flex-col rounded-[14px] border border-[#E5EAF0] bg-[#F7F8FA] p-4">
                      <p className="text-[9px] font-bold uppercase leading-4 tracking-[0.16em] text-[#9299A3]">Order tracking</p>
                      <p className="mt-3 text-[18px] font-semibold leading-[1.25] tracking-[-0.015em] text-[#252A32]">Included</p>
                      <p className="mt-2 text-[11px] leading-[1.5] text-[#858C96]">After dispatch</p>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2.5 flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9299A3]">Estimated delivery</span>
                      <span className="h-px flex-1 bg-[#ECEEF1]" />
                    </div>
                    <div className="overflow-hidden rounded-[13px] border border-[#E9EDF2]">
                      {[
                        ["US, Canada, Europe, Australia & New Zealand", "5â€“9 business days"],
                        ["United Kingdom", "5â€“8 business days"],
                        ["Other destinations", "5â€“12 business days"],
                        ["Battery products", "4â€“10 business days"],
                      ].map(([region, timing], index) => (
                        <div key={region} className={`flex items-center justify-between gap-3 px-3.5 py-3.5 ${index ? "border-t border-[#ECEEF1]" : ""}`}>
                          <span className="min-w-0 flex-1 text-[11px] leading-[1.65] text-[#626873]">{region}</span>
                          <span className="max-w-[44%] shrink-0 text-right text-[11px] font-semibold leading-[1.55] text-[#303640]">{timing}</span>
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-[10px] leading-[1.6] text-[#9299A3]">
                      Battery delivery estimates apply after dispatch and may vary by destination and carrier.
                    </p>
                  </div>

                  <div className="flex gap-2.5 rounded-[12px] bg-[#F7F8FA] p-3.5">
                    <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#7B8796]" />
                    <p className="text-[11px] leading-[1.7] text-[#747C87]">
                      Delivery times are estimates, not guarantees. Customs, weather, carrier delays and other local disruptions may affect delivery.
                    </p>
                  </div>
                </div>
              ) : activeTrustInfo.title === "30-day returns" ? (
                <div className="space-y-5">
                  {/* Main guarantee */}
                  <div className="overflow-hidden rounded-[16px] border border-[#DCE8F8] bg-gradient-to-br from-[#F4F8FF] via-white to-[#F7FAFF] p-4 sm:p-5">
                    <div className="flex items-center gap-2">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#E5F0FF] text-[#1769C2]">
                        <ShieldCheck size={17} strokeWidth={2} />
                      </span>
                      <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#3974B8]">
                        INFIBETTER replacement promise
                      </span>
                    </div>
                    <h3 className="mt-3 text-[21px] font-semibold leading-tight tracking-[-0.04em] text-[#1D2735] sm:text-[24px]">
                      30-Day Replacement Guarantee
                    </h3>
                    <p className="mt-2 text-[12px] font-semibold leading-5 text-[#34465D] sm:text-[13px]">
                      Shop with Confidence. We&apos;ve Got You Covered.
                    </p>
                    <p className="mt-2 text-[12px] leading-[1.75] text-[#667386]">
                      At INFIBETTER, we stand behind the quality of our products. If your item has a verified manufacturing defect within 30 days of delivery, we&apos;ll replace it with a brand-new product at no additional cost.
                    </p>
                    <div className="mt-4 flex items-center gap-3 rounded-[12px] border border-[#DCE8F8] bg-white/90 px-3.5 py-3">
                      <span className="text-[30px] font-semibold leading-none tracking-[-0.05em] text-[#1769C2]">30</span>
                      <span className="text-[11px] leading-[1.5] text-[#667386]">
                        <strong className="block text-[12px] text-[#26364A]">Days from delivery</strong>
                        For verified manufacturing defects
                      </span>
                    </div>
                  </div>

                  {/* What's covered */}
                  <section>
                    <div className="mb-3 flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7D8795]">What&apos;s covered</span>
                      <span className="h-px flex-1 bg-[#E9EDF2]" />
                    </div>
                    <ul className="space-y-2.5">
                      {[
                        "Manufacturing defects",
                        "Technical faults caused by manufacturing issues",
                        "Products damaged due to manufacturing defects",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-[12px] leading-[1.65] text-[#566273]">
                          <Check size={15} className="mt-0.5 shrink-0 text-[#16845B]" strokeWidth={2.2} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  {/* Customer promise */}
                  <section>
                    <div className="mb-3 flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7D8795]">Our promise to you</span>
                      <span className="h-px flex-1 bg-[#E9EDF2]" />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        {
                          title: "100% Free Replacement",
                          detail: "A brand-new replacement product.",
                          icon: PackageCheck,
                        },
                        {
                          title: "Free Return Shipping",
                          detail: "We cover return shipping for approved claims.",
                          icon: Truck,
                        },
                        {
                          title: "Free Delivery",
                          detail: "Your replacement ships at no extra charge.",
                          icon: Package,
                        },
                        {
                          title: "Zero Additional Fees",
                          detail: "No hidden or unexpected charges.",
                          icon: BadgeCheck,
                        },
                      ].map(({ title, detail, icon: Icon }) => (
                        <div key={title} className="min-w-0 rounded-[12px] border border-[#E6EBF1] bg-[#F8FAFC] p-3">
                          <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-white text-[#3974B8] shadow-[0_1px_3px_rgba(20,35,55,0.07)]">
                            <Icon size={16} strokeWidth={1.8} />
                          </span>
                          <p className="mt-2 text-[11px] font-semibold leading-[1.4] text-[#2D3949]">{title}</p>
                          <p className="mt-1 text-[10px] leading-[1.55] text-[#7B8795]">{detail}</p>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* How to request */}
                  <section className="rounded-[14px] border border-[#E6EBF1] p-3.5 sm:p-4">
                    <div className="flex items-center gap-2">
                      <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-[#F0F5FC] text-[#3974B8]">
                        <Mail size={16} />
                      </span>
                      <h3 className="text-[12px] font-semibold text-[#2D3949]">How to request a replacement</h3>
                    </div>
                    <p className="mt-2 text-[11px] leading-[1.7] text-[#687587]">
                      Contact our support team with your order number and clear photos or videos showing the issue. Once the manufacturing defect is verified, we&apos;ll guide you through the replacement process.
                    </p>
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent("infibetter:open-support"))}
                      className="mt-3 inline-flex min-h-9 items-center justify-center gap-2 rounded-[9px] bg-[#1769C2] px-3.5 text-[11px] font-semibold text-white transition hover:bg-[#125BA9]"
                    >
                      Contact support
                      <ArrowUpRight size={13} />
                    </button>
                  </section>

                  {/* Important limitations */}
                  <div className="rounded-[12px] border border-[#F0E5D2] bg-[#FFFBF4] p-3.5">
                    <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#9A7848]">Important notes</p>
                    <p className="mt-1.5 text-[11px] leading-[1.7] text-[#786B58]">
                      This guarantee applies exclusively to verified manufacturing defects. It does not cover accidental damage, misuse, improper handling, or damage caused by the customer.
                    </p>
                    <p className="mt-2 text-[10px] font-medium leading-[1.6] text-[#786B58]">
                      Your statutory consumer rights remain unaffected.
                    </p>
                  </div>
                </div>
              ) : activeTrustInfo.title === "Secure checkout" ? (
                <div className="space-y-5">
                  <div className="rounded-[15px] border border-[#DCE8F8] bg-gradient-to-br from-[#F4F8FF] via-white to-[#F8FAFD] p-4 sm:p-5">
                    <div className="flex items-center gap-2">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#E5F0FF] text-[#1769C2]">
                        <ShieldCheck size={17} strokeWidth={2} />
                      </span>
                      <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#3974B8]">
                        INFIBETTER payment protection
                      </span>
                    </div>
                    <h3 className="mt-3 text-[21px] font-semibold leading-tight tracking-[-0.04em] text-[#1D2735] sm:text-[24px]">
                      Secure &amp; Trusted Checkout
                    </h3>
                    <p className="mt-2 text-[12px] font-semibold leading-5 text-[#34465D]">
                      Your security and peace of mind are our top priorities.
                    </p>
                    <p className="mt-2 text-[12px] leading-[1.75] text-[#667386]">
                      At INFIBETTER, we make online shopping simple, convenient, and secure through trusted payment processing with PayPal.
                    </p>
                  </div>

                  <section>
                    <div className="mb-3 flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7D8795]">Trusted payment with PayPal</span>
                      <span className="h-px flex-1 bg-[#E9EDF2]" />
                    </div>
                    <div className="flex items-start gap-3 rounded-[13px] border border-[#E6EBF1] bg-[#F8FAFC] p-3.5">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-[#E9EDF2] bg-white">
                        <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
                          <path d="M12.1 4.2h9.1c4.1 0 6.1 2.1 5.4 5.9-.8 4.3-3.5 6.3-7.6 6.3h-3.2l-1.1 5.1H9.4l2.7-17.3Z" fill="#003087"/>
                          <path d="M8.7 6.3h9.1c4.1 0 6.1 2.1 5.4 5.9-.8 4.3-3.5 6.3-7.6 6.3h-3.2l-1.1 5.1H6l2.7-17.3Z" fill="#009CDE"/>
                        </svg>
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-[#303B4A]">Trusted Payment with PayPal</p>
                        <p className="mt-1 text-[11px] leading-[1.7] text-[#748092]">
                          We partner with PayPal, a globally recognized payment platform, to process your transactions securely and reliably.
                        </p>
                      </div>
                    </div>
                  </section>

                  <section id="payment-options" className="scroll-mt-24">
                    <div className="mb-3 flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7D8795]">Accepted payment methods</span>
                      <span className="h-px flex-1 bg-[#E9EDF2]" />
                    </div>
                    <p className="text-[11px] leading-[1.7] text-[#687587]">
                      We accept the following payment methods through PayPal, subject to availability at checkout:
                    </p>
                    <div className="mt-3 flex w-full items-center justify-between gap-1.5 rounded-[12px] border border-[#E6EBF1] bg-white px-2 py-2 sm:gap-3 sm:px-4">
                      <span className="flex min-w-0 flex-1 items-center justify-center" aria-label="Visa">
                        <svg viewBox="0 0 64 24" className="h-5 w-full max-w-[48px]" role="img">
                          <text x="32" y="18" textAnchor="middle" fill="#1434CB" fontFamily="Arial, Helvetica, sans-serif" fontSize="21" fontWeight="900" fontStyle="italic">VISA</text>
                        </svg>
                      </span>
                      <span className="flex min-w-0 flex-1 items-center justify-center" aria-label="Mastercard">
                        <svg viewBox="0 0 64 30" className="h-6 w-full max-w-[44px]" role="img">
                          <circle cx="25" cy="15" r="10" fill="#EB001B"/>
                          <circle cx="39" cy="15" r="10" fill="#F79E1B"/>
                          <path d="M32 7.1a10 10 0 0 1 0 15.8 10 10 0 0 1 0-15.8Z" fill="#FF5F00"/>
                        </svg>
                      </span>
                      <span className="flex min-w-0 flex-1 items-center justify-center" aria-label="American Express">
                        <svg viewBox="0 0 92 28" className="h-5 w-full max-w-[54px]" role="img">
                          <rect x="1" y="2" width="90" height="24" rx="4" fill="#2E77BC"/>
                          <text x="46" y="12" textAnchor="middle" fill="#FFFFFF" fontFamily="Arial, Helvetica, sans-serif" fontSize="7" fontWeight="800">AMERICAN</text>
                          <text x="46" y="21" textAnchor="middle" fill="#FFFFFF" fontFamily="Arial, Helvetica, sans-serif" fontSize="9" fontWeight="900">EXPRESS</text>
                        </svg>
                      </span>
                      <span className="flex min-w-0 flex-1 items-center justify-center" aria-label="Discover">
                        <svg viewBox="0 0 92 28" className="h-5 w-full max-w-[56px]" role="img">
                          <text x="43" y="18" textAnchor="middle" fill="#252525" fontFamily="Arial, Helvetica, sans-serif" fontSize="15" fontWeight="800">DISCOVER</text>
                          <path d="M47 19c7 0 12-2 16-6-3 7-9 10-16 10Z" fill="#F58220"/>
                        </svg>
                      </span>
                      <span className="flex min-w-0 flex-1 items-center justify-center" aria-label="PayPal">
                        <svg viewBox="0 0 132 32" className="h-5 w-full max-w-[66px]" role="img">
                          <path d="M12 3h10c5 0 7 2.5 6 7-.8 4.5-3.6 6.5-8 6.5h-3l-1.2 6H9L12 3Z" fill="#003087"/>
                          <path d="M6 6h10c5 0 7 2.5 6 7-.8 4.5-3.6 6.5-8 6.5h-3l-1.2 6H3L6 6Z" fill="#009CDE"/>
                          <text x="36" y="22" fill="#253B80" fontFamily="Arial, Helvetica, sans-serif" fontSize="18" fontWeight="700">PayPal</text>
                        </svg>
                      </span>
                    </div>
                    <p className="mt-2.5 text-[10px] leading-[1.65] text-[#87919E]">
                      You can pay directly with an eligible credit or debit card without creating a PayPal account, where this option is available.
                    </p>
                  </section>

                  <section>
                    <div className="mb-3 flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7D8795]">Your payment security matters</span>
                      <span className="h-px flex-1 bg-[#E9EDF2]" />
                    </div>
                    <div className="space-y-2.5">
                      {[
                        {
                          title: "Secure Payment Processing",
                          detail: "Payments are processed through PayPal's secure payment infrastructure.",
                          icon: ShieldCheck,
                        },
                        {
                          title: "Buyer Protection",
                          detail: "Eligible PayPal transactions may qualify for PayPal Buyer Protection, subject to its terms and conditions.",
                          icon: BadgeCheck,
                        },
                        {
                          title: "Card Payment Convenience",
                          detail: "Pay using a supported credit or debit card without necessarily needing a PayPal account.",
                          icon: CreditCard,
                        },
                        {
                          title: "Payment Privacy",
                          detail: "Enter your payment details only through the secure checkout payment form.",
                          icon: LockKeyhole,
                        },
                      ].map(({ title, detail, icon: Icon }) => (
                        <div key={title} className="flex items-start gap-3 rounded-[12px] border border-[#E9EDF2] bg-[#F8FAFC] p-3">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-white text-[#3974B8] shadow-[0_1px_3px_rgba(20,35,55,0.07)]">
                            <Icon size={16} strokeWidth={1.8} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-[#303B4A]">{title}</p>
                            <p className="mt-1 text-[10px] leading-[1.65] text-[#7B8795]">{detail}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <div className="rounded-[12px] border border-[#E6EBF1] bg-white p-3.5">
                    <p className="text-[11px] font-semibold text-[#303B4A]">Simple &amp; Transparent Checkout</p>
                    <p className="mt-1.5 text-[11px] leading-[1.7] text-[#687587]">
                      Available payment options are clearly displayed during checkout, allowing you to choose the method that works best for you. Your payment will be processed using your selected payment method.
                    </p>
                  </div>

                  <div className="rounded-[12px] bg-[#F7F8FA] p-3.5">
                    <p className="text-[11px] font-semibold text-[#303B4A]">Need Help?</p>
                    <p className="mt-1 text-[11px] leading-[1.7] text-[#687587]">
                      If you have any questions about a payment or transaction, our customer support team is always here to help.
                    </p>
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent("infibetter:open-support"))}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1769C2] hover:underline"
                    >
                      Contact support <ArrowUpRight size={12} />
                    </button>
                  </div>

                  <p className="text-center text-[12px] font-semibold text-[#34465D]">
                    Shop with confidence. Your security matters to us.
                  </p>

                  {/* Payment logos placed at the end of the content */}
                  <div className="border-t border-[#E9EDF2] pt-4">
                    <p className="mb-3 text-center text-[9px] font-bold uppercase tracking-[0.14em] text-[#9AA3AF]">
                      Payment methods
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <span className="flex h-8 items-center justify-center rounded-[7px] border border-[#E8EBF0] bg-white px-2.5">
                        <svg viewBox="0 0 64 24" className="h-5 w-12" role="img" aria-label="Visa">
                          <text x="32" y="18" textAnchor="middle" fill="#1434CB" fontFamily="Arial, Helvetica, sans-serif" fontSize="21" fontWeight="900" fontStyle="italic">VISA</text>
                        </svg>
                      </span>
                      <span className="flex h-8 items-center justify-center rounded-[7px] border border-[#E8EBF0] bg-white px-2.5">
                        <svg viewBox="0 0 64 30" className="h-6 w-12" role="img" aria-label="Mastercard">
                          <circle cx="25" cy="15" r="10" fill="#EB001B"/>
                          <circle cx="39" cy="15" r="10" fill="#F79E1B"/>
                          <path d="M32 7.1a10 10 0 0 1 0 15.8 10 10 0 0 1 0-15.8Z" fill="#FF5F00"/>
                        </svg>
                      </span>
                      <span className="flex h-8 items-center justify-center rounded-[7px] border border-[#E8EBF0] bg-white px-2">
                        <svg viewBox="0 0 92 28" className="h-5 w-12" role="img" aria-label="American Express">
                          <rect x="1" y="2" width="90" height="24" rx="4" fill="#2E77BC"/>
                          <text x="46" y="12" textAnchor="middle" fill="#FFFFFF" fontFamily="Arial, Helvetica, sans-serif" fontSize="7" fontWeight="800">AMERICAN</text>
                          <text x="46" y="21" textAnchor="middle" fill="#FFFFFF" fontFamily="Arial, Helvetica, sans-serif" fontSize="9" fontWeight="900">EXPRESS</text>
                        </svg>
                      </span>
                      <span className="flex h-8 items-center justify-center rounded-[7px] border border-[#E8EBF0] bg-white px-2">
                        <svg viewBox="0 0 92 28" className="h-5 w-12" role="img" aria-label="Discover">
                          <text x="43" y="18" textAnchor="middle" fill="#252525" fontFamily="Arial, Helvetica, sans-serif" fontSize="15" fontWeight="800">DISCOVER</text>
                          <path d="M47 19c7 0 12-2 16-6-3 7-9 10-16 10Z" fill="#F58220"/>
                        </svg>
                      </span>
                      <span className="flex h-8 items-center justify-center rounded-[7px] border border-[#E8EBF0] bg-white px-2.5">
                        <svg viewBox="0 0 100 30" className="h-5 w-14" role="img" aria-label="PayPal">
                          <path d="M30 3h10c5 0 7 2.5 6 7-.8 4.5-3.6 6.5-8 6.5h-3l-1.2 6H27L30 3Z" fill="#003087"/>
                          <path d="M24 6h10c5 0 7 2.5 6 7-.8 4.5-3.6 6.5-8 6.5h-3l-1.2 6H21L24 6Z" fill="#009CDE"/>
                          <text x="65" y="20" fill="#253B80" fontFamily="Arial, Helvetica, sans-serif" fontSize="15" fontWeight="700">PayPal</text>
                        </svg>
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-[15px] border border-[#DCE8F8] bg-gradient-to-br from-[#F4F8FF] via-white to-[#F8FAFD] p-4 sm:p-5">
                    <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#3974B8]">
                      INFIBETTER customer care
                    </p>
                    <h3 className="mt-2 text-[19px] font-semibold leading-tight tracking-[-0.035em] text-[#1D2735] sm:text-[21px]">
                      We're Here to Help
                    </h3>
                    <p className="mt-2 text-[12px] leading-[1.75] text-[#667386]">
                      Your satisfaction matters to us. Whether you have a question about your order, shipping, delivery, returns, or product information, our support team is always happy to assist.
                    </p>
                    <p className="mt-3 text-[12px] font-semibold text-[#26364A]">
                      We're just an email away.
                    </p>
                  </div>

                  <section>
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7D8795]">
                      Email our support team
                    </p>
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent("infibetter:open-support"))}
                      className="flex min-h-[58px] w-full items-center justify-between gap-3 rounded-[13px] border border-[#DCE5F0] bg-white px-4 py-3 text-left shadow-[0_1px_3px_rgba(20,35,55,0.04)] transition hover:border-[#B8CBE2] hover:bg-[#F8FAFC]"
                    >
                      <span className="min-w-0">
                        <span className="block text-[11px] leading-5 text-[#7B8795]">
                          Have a question or need assistance? Reach out anytime.
                        </span>
                        <span className="mt-0.5 block truncate text-[13px] font-semibold text-[#1769C2]">
                          support@infibetter.com
                        </span>
                      </span>
                      <ArrowUpRight size={17} className="shrink-0 text-[#64748B]" />
                    </button>
                  </section>

                  <section>
                    <div className="mb-3 flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7D8795]">How we can help</span>
                      <span className="h-px flex-1 bg-[#E9EDF2]" />
                    </div>
                    <div className="space-y-2.5">
                      {[
                        { title: "Order Support", detail: "Questions about your order, payment, or order status.", icon: PackageCheck },
                        { title: "Shipping & Delivery", detail: "Updates and assistance with your shipment.", icon: Truck },
                        { title: "Product Assistance", detail: "Questions about product features, usage, or technical issues.", icon: Headphones },
                        { title: "Returns & Replacements", detail: "Help with eligible replacement requests and product issues.", icon: RefreshCw },
                      ].map(({ title, detail, icon: Icon }) => (
                        <div key={title} className="flex items-start gap-3 rounded-[12px] border border-[#E9EDF2] bg-[#F8FAFC] p-3">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-white text-[#3974B8] shadow-[0_1px_3px_rgba(20,35,55,0.07)]">
                            <Icon size={16} strokeWidth={1.8} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-[#303B4A]">{title}</p>
                            <p className="mt-1 text-[10px] leading-[1.65] text-[#7B8795]">{detail}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="rounded-[13px] border border-[#E6EBF1] p-3.5">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7D8795]">
                      To help us assist you faster
                    </p>
                    <ul className="space-y-2.5">
                      {[
                        "Your order number.",
                        "A brief description of your question or issue.",
                        "For damaged, defective, or incorrect items, photos or a short video showing the product and its packaging.",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-[11px] leading-[1.65] text-[#626D7C]">
                          <Check size={15} className="mt-0.5 shrink-0 text-[#16845B]" strokeWidth={2.2} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <div className="rounded-[12px] bg-[#F4F7FA] p-3.5">
                    <p className="text-[11px] font-semibold text-[#303B4A]">Our Commitment to You</p>
                    <p className="mt-1.5 text-[11px] leading-[1.7] text-[#687587]">
                      Every customer matters to us. We aim to provide clear communication, helpful support, and a smooth shopping experience from checkout to delivery and beyond.
                    </p>
                  </div>

                  <p className="text-center text-[12px] font-semibold text-[#34465D]">
                    Thank you for choosing INFIBETTER. We're always here when you need us.
                  </p>
                </div>
              )}
            </div>

            <div className="shrink-0 border-t border-[#EEECE7] bg-[#FFFEFC] px-5 py-3.5 sm:px-7">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[10px] font-medium tracking-[0.02em] text-[#A0A5AD]">
                  We're here to help
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTrustInfo(null)}
                  className="
                    inline-flex min-h-10 items-center justify-center
                    rounded-full bg-[#17191C] px-6
                    text-[12px] font-semibold text-white
                    transition-colors hover:bg-[#34383D]
                    focus-visible:outline-none focus-visible:ring-2
                    focus-visible:ring-[#0071E3] focus-visible:ring-offset-2
                  "
                >
                  Got it
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Newsletter signup popup — displayed on product detail pages. */}
      <NewsletterPopup />

    </main>
    </PayPalScriptProvider>
  );

}