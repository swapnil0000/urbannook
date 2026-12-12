import { apiSlice } from './apiSlice';
import { getApiV2Url } from '../../config/appUrls';

export const testimonialsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Global homepage testimonials
    getTestimonials: builder.query({
      query: () => `${getApiV2Url()}/home/testimonials`,
      // v2 sends the list itself; the pages read data.testimonials.
      transformResponse: (res) => (Array.isArray(res?.data) ? { ...res, data: { testimonials: res.data } } : res),
      providesTags: ['Testimonials'],
    }),
    // Rating, review count and up to 5 reviews from the Google business profile
    getGoogleReviews: builder.query({
      query: () => `${getApiV2Url()}/home/google-reviews`,
    }),
    submitTestimonial: builder.mutation({
      query: (testimonialData) => ({
        url: 'testimonials',
        method: 'POST',
        body: testimonialData,
      }),
      invalidatesTags: ['Testimonials'],
    }),

    // Product-specific reviews
    getProductReviews: builder.query({
      query: (productId) => `${getApiV2Url()}/products/${encodeURIComponent(productId)}/reviews`,
      providesTags: (_, __, productId) => [{ type: 'ProductReviews', id: productId }],
    }),
    submitProductReview: builder.mutation({
      query: (formData) => ({
        url: `${getApiV2Url()}/reviews`,
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: (_, __, arg) => [{ type: 'ProductReviews', id: arg.get?.('productId') }],
    }),
    updateProductReview: builder.mutation({
      query: ({ reviewId, formData }) => ({
        url: `${getApiV2Url()}/reviews/${reviewId}`,
        method: 'PATCH',
        body: formData,
      }),
      invalidatesTags: (_, __, arg) => [{ type: 'ProductReviews', id: arg.formData?.get?.('productId') }],
    }),
  }),
});

export const {
  useGetTestimonialsQuery,
  useGetGoogleReviewsQuery,
  useSubmitTestimonialMutation,
  useGetProductReviewsQuery,
  useSubmitProductReviewMutation,
  useUpdateProductReviewMutation,
} = testimonialsApi;
