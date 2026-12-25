import { useParams } from 'react-router-dom';
import { useGetBlogPostQuery } from '../../store/api/productsApi';
import SEOHead from '../../component/SEOHead';
import NotFound from '../NotFound';
import { toPicks } from './blogPicks';
import { storyTheme } from './blogTheme';
import BlogStory from './BlogStory';

const SITE = 'https://www.urbannook.in';

// /blog/:slug — one post from Admin → Blog. Every post uses the same clean layout
// (BlogStory.jsx); blogTheme.storyTheme picks its labels and links. contentHtml is
// sanitised on save (admin) and again by the API (server/src/modules/content/blogHtml.js),
// so it is rendered as HTML there. The "old Japan" journal style (washi paper, kanji,
// Japanese web fonts) was dropped on 25 Dec 2026.
const BlogPostPage = () => {
  const { slug } = useParams();
  const { data, isLoading, error } = useGetBlogPostQuery(slug);
  const post = data?.data;

  if (isLoading) {
    return <div className="min-h-[70vh] grid place-items-center bg-[#fbfaf7]"><div className="w-12 h-12 border-2 border-[#0e1530] border-t-transparent rounded-full animate-spin" /></div>;
  }
  if (error?.status === 404 || (!error && !post)) return <NotFound />;
  if (error) {
    return (
      <div className="min-h-[70vh] grid place-items-center bg-paper font-inter text-center px-5">
        {/* No noIndex here: a passing API error while Google renders the page must not
            drop a live post from the index (zoro-swords-explained, Dec 2026). Real
            missing posts still get NotFound, which is noindex. */}
        <SEOHead title="Unable to load" />
        <div>
          <h1 className="text-2xl font-extrabold">Unable to load this story</h1>
          <button onClick={() => window.location.reload()} className="gl-press bg-brand text-white font-bold text-sm px-7 py-3.5 rounded-xl mt-6 hover:bg-brandHi">Retry</button>
        </div>
      </div>
    );
  }

  const url = `/blog/${post.slug}`;
  const description = post.metaDescription || post.excerpt || '';
  const products = post.products || [];
  const picks = toPicks(products, post.skus);
  // The "Shop the pieces" grid: the same exact variants, more of them.
  const shopPicks = toPicks(products, post.skus, 16);
  const listId = `blog_${post.slug}`;
  const listName = `Blog: ${post.title}`;
  const firstPick = picks.find((p) => !p.oos) || picks[0];
  const reviews = post.reviews || [];
  // Words and links for the one clean layout: New Year, gift / Secret Santa, or a normal story.
  const theme = storyTheme(post);
  const structuredData = [
    {
      '@context': 'https://schema.org', '@type': 'BlogPosting',
      headline: post.title, description, url: `${SITE}${url}`, mainEntityOfPage: `${SITE}${url}`,
      ...(post.coverImage ? { image: post.coverImage } : {}),
      ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
      ...(post.updatedAt ? { dateModified: post.updatedAt } : {}),
      author: { '@type': 'Organization', name: post.author || 'UrbanNook', url: `${SITE}/about-us` },
      publisher: { '@id': `${SITE}/#org` },
      ...(post.tags?.length ? { keywords: post.tags.join(', ') } : {}),
      // Linked products as plain Things: a Product item without offers/reviews is
      // flagged "invalid" by Google's product snippets (the product page itself
      // carries the full Product/Offer schema).
      ...(products.length ? { about: products.map((p) => ({ '@type': 'Thing', name: p.productName, url: `${SITE}/product/${p.productId}` })) } : {}),
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Journal', item: `${SITE}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: `${SITE}${url}` },
      ],
    },
  ];

  // metaTitle is used as written; otherwise "<title> | UrbanNook". Admin → SEO Pages can still override.
  const seo = (
    <SEOHead
      title={post.title}
      rawTitle={post.metaTitle || undefined}
      description={description}
      url={url}
      image={post.coverImage || undefined}
      type="article"
      structuredData={structuredData}
    />
  );

  return (
    <>
      {seo}
      <BlogStory post={post} theme={theme} picks={picks} shopPicks={shopPicks} firstPick={firstPick} listId={listId} listName={listName} reviews={reviews} />
    </>
  );
};

export default BlogPostPage;
