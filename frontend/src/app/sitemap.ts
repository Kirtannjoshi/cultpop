import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://cultpop.com';
  const routes = [
    '',
    '/movie',
    '/tv',
    '/music',
    '/music/charts',
    '/games',
    '/games/charts',
    '/games/trending',
    '/books',
    '/books/charts',
    '/books/bestsellers',
    '/explore',
    '/feed',
    '/offline',
    '/privacy',
    '/terms',
  ];

  return routes.map((route) => {
    const isChart =
      route.includes('charts') ||
      route.includes('trending') ||
      route.includes('bestsellers');

    return {
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: (isChart ? 'daily' : 'weekly') as
        | 'daily'
        | 'weekly'
        | 'always'
        | 'hourly'
        | 'monthly'
        | 'yearly'
        | 'never',
      priority: route === '' ? 1.0 : isChart ? 0.9 : 0.8,
    };
  });
}

