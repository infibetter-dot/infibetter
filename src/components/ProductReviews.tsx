import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Star,
  ImagePlus,
  X,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";

interface ProductReview {
  id: string;
  product_id: string;
  customer_name: string;
  rating: number;
  title: string | null;
  content: string;
  image_url: string | null;
  video_url: string | null;
  verified_purchase: boolean;
  is_visible: boolean;
  sort_order: number;
  created_at: string;
  country_code: string | null;
}

interface ProductReviewsProps {
  productId: string;
}

/* =========================================================
   TRUSTPILOT-INSPIRED COLORS
========================================================= */

const REVIEW_GREEN = "#00B67A";
const VERIFIED_GREEN = "#008F68";
const VERIFIED_BG = "#F0FAF7";

const REVIEW_COUNTRIES: Record<string, { flag: string; name: string }> = {
  US: { flag: "🇺🇸", name: "United States" },
  GB: { flag: "🇬🇧", name: "United Kingdom" },
  AU: { flag: "🇦🇺", name: "Australia" },
  CA: { flag: "🇨🇦", name: "Canada" },
  NZ: { flag: "🇳🇿", name: "New Zealand" },
  DE: { flag: "🇩🇪", name: "Germany" },
  FR: { flag: "🇫🇷", name: "France" },
  IT: { flag: "🇮🇹", name: "Italy" },
  ES: { flag: "🇪🇸", name: "Spain" },
  NL: { flag: "🇳🇱", name: "Netherlands" },
  SG: { flag: "🇸🇬", name: "Singapore" },
};

function formatReviewDate(value: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

/* =========================================================
   TRUSTPILOT-STYLE STAR
========================================================= */

function ReviewStar({
  size = "sm",
  filled = true,
}: {
  size?: "sm" | "md";
  filled?: boolean;
}) {
  const boxSize =
    size === "md"
      ? "h-[17px] w-[17px]"
      : "h-[14px] w-[14px]";

  const iconSize =
    size === "md" ? 10 : 8;

  return (
    <span
      className={`
        inline-flex
        ${boxSize}
        shrink-0
        items-center
        justify-center
        ${
          filled
            ? "bg-[#00B67A]"
            : "bg-[#E6E6E6]"
        }
      `}
      aria-hidden="true"
    >
      <Star
        size={iconSize}
        strokeWidth={2.5}
        className="fill-white text-white"
      />
    </span>
  );
}

/* =========================================================
   STAR GROUP
========================================================= */

function ReviewStars({
  rating,
  size = "sm",
}: {
  rating: number;
  size?: "sm" | "md";
}) {
  const normalizedRating = Math.max(
    0,
    Math.min(
      5,
      Math.round(Number(rating)),
    ),
  );

  return (
    <div
      className="flex items-center gap-[2px]"
      aria-label={`${normalizedRating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map(
        (star) => (
          <ReviewStar
            key={star}
            size={size}
            filled={
              star <=
              normalizedRating
            }
          />
        ),
      )}
    </div>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function ProductReviews({
  productId,
}: ProductReviewsProps) {
  /* =======================================================
     LOCAL REVIEW LIST STATE

     Mobile  = 3 reviews
     Desktop = 4 reviews
  ======================================================= */

  const [showAllReviews, setShowAllReviews] =
    useState(false);

  const [isDesktop, setIsDesktop] =
    useState(false);
  const queryClient = useQueryClient();
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewName, setReviewName] = useState("");
  const [reviewCountry, setReviewCountry] = useState("US");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewContent, setReviewContent] = useState("");
  const [reviewImage, setReviewImage] = useState<File | null>(null);
  const [reviewImagePreview, setReviewImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");

  /* =======================================================
     RESPONSIVE REVIEW COUNT

     This does NOT affect Supabase.
     It only controls how many reviews are rendered.
  ======================================================= */

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(min-width: 768px)",
    );

    const updateViewport = () => {
      setIsDesktop(
        mediaQuery.matches,
      );
    };

    updateViewport();

    mediaQuery.addEventListener(
      "change",
      updateViewport,
    );

    return () => {
      mediaQuery.removeEventListener(
        "change",
        updateViewport,
      );
    };
  }, []);

  /* =======================================================
     QUERY
  ======================================================= */

  const reviewsQuery = useQuery({
    queryKey: [
      "product-reviews",
      productId,
    ],

    enabled: Boolean(productId),

    queryFn: async () => {
      const { data, error } =
        await supabase
          .from("product_reviews")
          .select(
            `
              id,
              product_id,
              customer_name,
              rating,
              title,
              content,
              image_url,
              video_url,
              verified_purchase,
              is_visible,
              sort_order,
              created_at,
              country_code
            `,
          )
          .eq(
            "product_id",
            productId,
          )
          .eq(
            "is_visible",
            true,
          )
          .order("sort_order", {
            ascending: true,
          })
          .order("created_at", {
            ascending: false,
          });

      if (error) {
        console.error(
          "PRODUCT REVIEWS QUERY ERROR:",
          error,
        );

        throw new Error(
          error.message,
        );
      }

      return (data ??
        []) as ProductReview[];
    },
  });

  const reviews = useMemo(() => {
    const rows = reviewsQuery.data ?? [];

    // Preserve Admin ordering within each group, but show customer media first.
    const withPhotos = rows.filter((review) => Boolean(review.image_url));
    const withVideos = rows.filter(
      (review) => !review.image_url && Boolean(review.video_url),
    );
    const textOnly = rows.filter(
      (review) => !review.image_url && !review.video_url,
    );

    return [...withPhotos, ...withVideos, ...textOnly];
  }, [reviewsQuery.data]);

  /* =======================================================
     STATS
  ======================================================= */

  const stats = useMemo(() => {
    const total =
      reviews.length;

    if (!total) {
      return {
        total: 0,
        average: 0,
        counts: [
          0,
          0,
          0,
          0,
          0,
        ],
      };
    }

    const counts = [
      0,
      0,
      0,
      0,
      0,
    ];

    reviews.forEach(
      (review) => {
        const rating =
          Math.max(
            1,
            Math.min(
              5,
              Number(
                review.rating,
              ),
            ),
          );

        counts[
          rating - 1
        ] += 1;
      },
    );

    const average =
      reviews.reduce(
        (
          sum,
          review,
        ) =>
          sum +
          Number(
            review.rating,
          ),
        0,
      ) / total;

    return {
      total,
      average,
      counts,
    };
  }, [reviews]);

  /* =======================================================
     INITIAL REVIEW COUNT

     Mobile: 3
     Desktop: 4
  ======================================================= */

  const initialReviewCount =
    isDesktop ? 4 : 3;

  /* =======================================================
     VISIBLE REVIEWS

     IMPORTANT:
     This is local UI filtering only.
     Supabase query remains unchanged.
  ======================================================= */

  const visibleReviews =
    showAllReviews
      ? reviews
      : reviews.slice(
          0,
          initialReviewCount,
        );

  const canToggleReviews =
    reviews.length >
    initialReviewCount;

  /* =======================================================
     LOADING
  ======================================================= */

  if (
    reviewsQuery.isLoading
  ) {
    return (
      <section className="border-t border-[#E5E5E5] bg-white">
        <div className="mx-auto max-w-[1000px] px-5 py-12 md:px-8 md:py-16">
          <div className="animate-pulse">
            <div className="mx-auto h-3 w-32 rounded bg-[#F2F2F2]" />

            <div className="mx-auto mt-3 h-8 w-64 rounded bg-[#F2F2F2]" />

            <div className="mx-auto mt-6 h-[220px] max-w-[900px] rounded-[16px] bg-[#F5F5F7]" />

            <div className="mx-auto mt-6 h-28 max-w-[900px] rounded bg-[#F5F5F7]" />
          </div>
        </div>
      </section>
    );
  }

  /* =======================================================
     REVIEW SUBMISSION
     New customer reviews are submitted as pending moderation.
  ======================================================= */

  const handleReviewSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setSubmitMessage("");

    let uploadedImageUrl: string | null = null;

    try {
      // Review images are uploaded to Cloudflare R2 through the existing API.
      if (reviewImage) {
        const formData = new FormData();
        formData.append("file", reviewImage);
        formData.append("productId", productId);

        const uploadResponse = await fetch("/api/upload-r2", {
          method: "POST",
          body: formData,
        });
        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok || !uploadResult?.success || !uploadResult?.url) {
          throw new Error(uploadResult?.error || "Image upload failed.");
        }
        uploadedImageUrl = uploadResult.url;
      }

      const { error } = await supabase.from("product_reviews").insert({
        product_id: productId,
        customer_name: reviewName.trim(),
        rating: reviewRating,
        title: reviewTitle.trim() || null,
        content: reviewContent.trim(),
        image_url: uploadedImageUrl,
        country_code: reviewCountry,
        is_visible: false,
        verified_purchase: false,
        sort_order: 0,
      });

      if (error) throw error;
    } catch (error) {
      console.error("PRODUCT REVIEW SUBMISSION ERROR:", error);
      setIsSubmitting(false);
      setSubmitMessage(error instanceof Error && error.message.toLowerCase().includes("image")
        ? "We couldn't upload your image. Please try another image."
        : "We couldn't submit your review. Please try again later.");
      return;
    }

    setIsSubmitting(false);

    setReviewName("");
    setReviewCountry("US");
    setReviewRating(5);
    setReviewTitle("");
    setReviewContent("");
    setReviewImage(null);
    setReviewImagePreview(null);
    setImageError("");
    setShowReviewForm(false);
    setSubmitMessage("Thank you! Your review has been submitted and is awaiting approval.");
    await queryClient.invalidateQueries({ queryKey: ["product-reviews", productId] });
  }

  /* =======================================================
     MAIN
  ======================================================= */

  return (
    <section className="border-t border-[#E5E5E5] bg-white">
      <div
        className="
          mx-auto
          max-w-[1000px]
          px-4
          py-12
          sm:px-5
          md:px-8
          md:py-16
        "
      >
        {/* =================================================
            HEADER
        ================================================= */}

        <div className="text-center">
          <p
            className="
              text-[9px]
              font-semibold
              uppercase
              tracking-[0.16em]
              text-[#6B6B6B]
            "
          >
            Customer reviews
          </p>

          <h2
            className="
              mt-2
              text-[27px]
              font-semibold
              leading-[1.12]
              tracking-[-0.035em]
              text-[#111111]
              sm:text-[34px]
            "
          >
            What customers are saying
          </h2>

          {/* Overall rating */}

          <div className="mt-3 flex items-center justify-center gap-2">
            <ReviewStars
              rating={stats.average}
              size="sm"
            />

            <span className="text-[12px] font-semibold text-[#111111]">
              {stats.average.toFixed(1)}
            </span>

            <span className="text-[11px] text-[#6B6B6B]">
              · {stats.total} reviews
            </span>
          </div>

          <div className="mt-5 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowReviewForm((current) => !current);
                setSubmitMessage("");
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#171717] px-6 text-[13px] font-medium text-white transition hover:bg-[#333333]"
              aria-expanded={showReviewForm}
            >
              {showReviewForm ? "Close review form" : "Write a Review"}
            </button>
            {submitMessage && (
              <p role="status" className="max-w-xl text-center text-[12px] text-[#008F68]">
                {submitMessage}
              </p>
            )}
          </div>
        </div>

        {showReviewForm && (
          <form
            onSubmit={handleReviewSubmit}
            className="mx-auto mt-6 max-w-[900px] rounded-[14px] border border-[#E5E5E5] bg-white p-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] sm:p-7"
          >
            <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111111]">Write your review</h3>
            <p className="mt-1 text-[12px] text-[#777777]">Share your experience with this product.</p>

            <div className="mt-5">
              <label className="mb-2 block text-[12px] font-medium text-[#333333]">Your rating</label>
              <div className="flex items-center gap-2" role="radiogroup" aria-label="Your rating">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setReviewRating(value)}
                    aria-label={`${value} star${value > 1 ? "s" : ""}`}
                    aria-pressed={reviewRating === value}
                    className="rounded p-1 transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#00B67A]"
                  >
                    <Star size={23} className={value <= reviewRating ? "fill-[#00B67A] text-[#00B67A]" : "text-[#CFCFCF]"} />
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="review-customer-name" className="mb-1.5 block text-[12px] font-medium text-[#333333]">Your name *</label>
                <input id="review-customer-name" required maxLength={80} value={reviewName} onChange={(event) => setReviewName(event.target.value)} className="min-h-[44px] w-full rounded-[8px] border border-[#DCDCDC] px-3 text-[13px] outline-none focus:border-[#777777]" placeholder="Enter your name" />
              </div>
              <div>
                <label htmlFor="review-country" className="mb-1.5 block text-[12px] font-medium text-[#333333]">Country *</label>
                <select id="review-country" required value={reviewCountry} onChange={(event) => setReviewCountry(event.target.value)} className="min-h-[44px] w-full rounded-[8px] border border-[#DCDCDC] bg-white px-3 text-[13px] outline-none focus:border-[#777777]">
                  {Object.entries(REVIEW_COUNTRIES).map(([code, country]) => (
                    <option key={code} value={code}>{country.flag} {country.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="review-title" className="mb-1.5 block text-[12px] font-medium text-[#333333]">Review title</label>
              <input id="review-title" maxLength={120} value={reviewTitle} onChange={(event) => setReviewTitle(event.target.value)} className="min-h-[44px] w-full rounded-[8px] border border-[#DCDCDC] px-3 text-[13px] outline-none focus:border-[#777777]" placeholder="Summarize your experience" />
            </div>

            <div className="mt-4">
              <label htmlFor="review-content" className="mb-1.5 block text-[12px] font-medium text-[#333333]">Your review *</label>
              <textarea id="review-content" required minLength={10} maxLength={3000} rows={5} value={reviewContent} onChange={(event) => setReviewContent(event.target.value)} className="w-full resize-y rounded-[8px] border border-[#DCDCDC] px-3 py-3 text-[13px] outline-none focus:border-[#777777]" placeholder="Tell us what you think about this product..." />
            </div>

            <div className="mt-4">
              <label htmlFor="review-image" className="mb-1.5 block text-[12px] font-medium text-[#333333]">
                Add a photo <span className="font-normal text-[#888888]">(optional)</span>
              </label>
              <input
                id="review-image"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  setImageError("");
                  if (!file) {
                    setReviewImage(null);
                    setReviewImagePreview(null);
                    return;
                  }
                  if (!file.type.startsWith("image/")) {
                    setImageError("Please select an image file.");
                    event.target.value = "";
                    return;
                  }
                  if (file.size > 5 * 1024 * 1024) {
                    setImageError("Image must be 5 MB or smaller.");
                    event.target.value = "";
                    return;
                  }
                  setReviewImage(file);
                  setReviewImagePreview(URL.createObjectURL(file));
                }}
              />
              <label
                htmlFor="review-image"
                className="flex min-h-[112px] cursor-pointer flex-col items-center justify-center rounded-[10px] border border-dashed border-[#D5D5D5] bg-[#FAFAFA] px-4 py-5 text-center transition hover:border-[#999999] hover:bg-[#F7F7F7]"
              >
                {reviewImagePreview ? (
                  <div className="relative">
                    <img src={reviewImagePreview} alt="Review upload preview" className="h-24 w-24 rounded-[8px] object-cover" />
                    <span className="mt-2 block max-w-[220px] truncate text-[11px] text-[#666666]">{reviewImage?.name}</span>
                  </div>
                ) : (
                  <>
                    <ImagePlus size={22} strokeWidth={1.6} className="text-[#777777]" />
                    <span className="mt-2 text-[12px] font-medium text-[#333333]">Click to upload a photo</span>
                    <span className="mt-1 text-[11px] text-[#888888]">JPG, PNG, WEBP or AVIF · Max 5 MB</span>
                  </>
                )}
              </label>
              {reviewImage && (
                <button
                  type="button"
                  onClick={() => {
                    setReviewImage(null);
                    setReviewImagePreview(null);
                    setImageError("");
                    const input = document.getElementById("review-image") as HTMLInputElement | null;
                    if (input) input.value = "";
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#666666] hover:text-[#111111]"
                >
                  <X size={13} /> Remove photo
                </button>
              )}
              {imageError && <p role="alert" className="mt-1.5 text-[11px] text-red-600">{imageError}</p>}
            </div>

            <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setShowReviewForm(false)} className="min-h-[44px] rounded-full border border-[#DCDCDC] px-5 text-[13px] font-medium text-[#333333] hover:bg-[#F7F7F7]">Cancel</button>
              <button type="submit" disabled={isSubmitting} className="min-h-[44px] rounded-full bg-[#171717] px-6 text-[13px] font-medium text-white transition hover:bg-[#333333] disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? "Submitting..." : "Submit Review"}</button>
            </div>
          </form>
        )}

        {/* =================================================
            REVIEW SUMMARY
        ================================================= */}

        <div
          className="
            mx-auto
            mt-6
            w-full
            max-w-[900px]
            overflow-hidden
            rounded-[14px]
            border
            border-[#E5E5E5]
            bg-white
            shadow-[0_2px_10px_rgba(0,0,0,0.04)]
            sm:mt-7
          "
        >
          <div
            className="
              grid
              grid-cols-1
              md:grid-cols-[175px_minmax(0,1fr)]
            "
          >
            {/* =================================================
                AVERAGE RATING
            ================================================= */}

            <div
              className="
                flex
                flex-col
                items-center
                justify-center
                border-b
                border-[#E5E5E5]
                px-4
                py-4
                md:border-b-0
                md:border-r
                md:px-5
                md:py-5
              "
            >
              <div
                className="
                  text-[34px]
                  font-semibold
                  leading-none
                  tracking-[-0.045em]
                  text-[#111111]
                  sm:text-[38px]
                "
              >
                {stats.average.toFixed(1)}
              </div>

              <div className="mt-1.5">
                <ReviewStars
                  rating={stats.average}
                  size="md"
                />
              </div>

              <p
                className="
                  mt-1
                  text-[10px]
                  leading-4
                  text-[#6B6B6B]
                "
              >
                Based on {stats.total} reviews
              </p>
            </div>

            {/* =================================================
                RATING DISTRIBUTION
            ================================================= */}

            <div
              className="
                flex
                flex-col
                justify-center
                px-4
                py-3.5
                sm:px-6
                sm:py-4
                md:px-8
                md:py-5
              "
            >
              {[5, 4, 3, 2, 1].map(
                (rating) => {
                  const count =
                    stats.counts[
                      rating - 1
                    ];

                  const percentage =
                    stats.total > 0
                      ? (count /
                          stats.total) *
                        100
                      : 0;

                  return (
                    <div
                      key={rating}
                      className="
                        flex
                        h-[23px]
                        min-w-0
                        items-center
                        gap-2
                      "
                    >
                      <span
                        className="
                          w-[34px]
                          shrink-0
                          text-[10px]
                          leading-none
                          text-[#6B6B6B]
                        "
                      >
                        {rating} star
                      </span>

                      <div
                        className="
                          h-[5px]
                          min-w-0
                          flex-1
                          overflow-hidden
                          rounded-full
                          bg-[#E6E6E6]
                        "
                      >
                        <div
                          className="
                            h-full
                            rounded-full
                            bg-[#00B67A]
                            transition-all
                            duration-500
                          "
                          style={{
                            width: `${percentage}%`,
                          }}
                        />
                      </div>

                      <span
                        className="
                          w-[18px]
                          shrink-0
                          text-right
                          text-[10px]
                          leading-none
                          text-[#6B6B6B]
                        "
                      >
                        {count}
                      </span>
                    </div>
                  );
                },
              )}
            </div>
          </div>
        </div>

        {/* =================================================
            REVIEW LIST
        ================================================= */}

        <div
          className="
            mt-7
            divide-y
            divide-[#E5E5E5]
            border-y
            border-[#E5E5E5]
          "
        >
          {visibleReviews.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-[#777777]">Be the first to review this product.</p>
          ) : visibleReviews.map(
            (review) => (
              <article
                key={review.id}
                className="py-6"
              >
                <div
                  className="
                    flex
                    flex-col
                    gap-4
                    sm:flex-row
                    sm:items-start
                    sm:justify-between
                  "
                >
                  {/* Review content */}

                  <div className="min-w-0">
                    {/* Stars */}

                    <ReviewStars
                      rating={
                        review.rating
                      }
                      size="sm"
                    />

                    {/* Title */}

                    {review.title && (
                      <h3
                        className="
                          mt-2
                          text-[14px]
                          font-semibold
                          tracking-[-0.01em]
                          text-[#111111]
                        "
                      >
                        {
                          review.title
                        }
                      </h3>
                    )}

                    {/* Content */}

                    <p
                      className="
                        mt-2
                        max-w-[720px]
                        text-[13px]
                        leading-6
                        text-[#424245]
                      "
                    >
                      {
                        review.content
                      }
                    </p>
                  </div>

                  {/* Customer */}

                  <div
                    className="
                      shrink-0
                      sm:text-right
                    "
                  >
                    <p
                      className="
                        text-[12px]
                        font-semibold
                        text-[#111111]
                      "
                    >
                      {
                        review.customer_name
                      }
                    </p>

                    {/* Review date and customer country */}
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#777777] sm:justify-end">
                      {review.country_code && REVIEW_COUNTRIES[review.country_code.toUpperCase()] && (
                        <span className="inline-flex items-center gap-1">
                          <span className="text-[14px] leading-none" role="img" aria-label={`${REVIEW_COUNTRIES[review.country_code.toUpperCase()].name} flag`}>
                            {REVIEW_COUNTRIES[review.country_code.toUpperCase()].flag}
                          </span>
                          <span>{REVIEW_COUNTRIES[review.country_code.toUpperCase()].name}</span>
                        </span>
                      )}
                      {review.country_code && REVIEW_COUNTRIES[review.country_code.toUpperCase()] && review.created_at && (
                        <span aria-hidden="true">·</span>
                      )}
                      {review.created_at && (
                        <time dateTime={review.created_at}>
                          {formatReviewDate(review.created_at)}
                        </time>
                      )}
                    </div>

                    {/* Verified purchase */}

                    {review.verified_purchase && (
                      <div
                        className="
                          mt-1
                          inline-flex
                          items-center
                          gap-1
                          rounded-full
                          bg-[#F0FAF7]
                          px-1.5
                          py-0.5
                          text-[10px]
                          font-medium
                          text-[#008F68]
                          sm:justify-end
                        "
                      >
                        <CheckCircle2
                          size={11}
                          strokeWidth={2}
                          className="text-[#00B67A]"
                        />

                        <span>
                          Verified
                          purchase
                        </span>
                      </div>
                    )}

                  </div>
                </div>

                {/* =================================================
                    MEDIA
                ================================================= */}

                {(review.image_url ||
                  review.video_url) && (
                  <div className="mt-4 flex gap-2">
                    {review.image_url && (
                      <img
                        src={
                          review.image_url
                        }
                        alt={`${review.customer_name} review`}
                        loading="lazy"
                        className="
                          h-20
                          w-20
                          rounded-[10px]
                          object-cover
                        "
                      />
                    )}

                    {review.video_url && (
                      <a
                        href={
                          review.video_url
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="
                          flex
                          h-20
                          items-center
                          rounded-[10px]
                          border
                          border-[#E5E5E5]
                          px-4
                          text-[11px]
                          font-medium
                          text-[#111111]
                          transition-colors
                          hover:bg-[#F5F5F5]
                        "
                      >
                        Watch video
                      </a>
                    )}
                  </div>
                )}
              </article>
            ),
          )}
        </div>

        {/* =================================================
            VIEW MORE / SHOW FEWER
        ================================================= */}

        {canToggleReviews && (
          <div className="flex justify-center pt-6">
            <button
              type="button"
              onClick={() =>
                setShowAllReviews(
                  (current) =>
                    !current,
                )
              }
              className="
                inline-flex
                min-h-[44px]
                items-center
                justify-center
                gap-1.5
                rounded-[8px]
                border
                border-[#E5E5E5]
                bg-white
                px-4
                text-[13px]
                font-medium
                text-[#111111]
                transition-colors
                duration-150
                hover:bg-[#F7F7F7]
                active:bg-[#F2F2F2]
              "
              aria-expanded={
                showAllReviews
              }
            >
              {showAllReviews ? (
                <>
                  <span>
                    Show fewer reviews
                  </span>

                  <ChevronUp
                    size={15}
                    strokeWidth={1.8}
                  />
                </>
              ) : (
                <>
                  <span>
                    View more reviews
                  </span>

                  <ChevronDown
                    size={15}
                    strokeWidth={1.8}
                  />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}