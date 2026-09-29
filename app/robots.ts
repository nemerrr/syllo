import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard', '/courses', '/schedule', '/tools', '/planner', '/calendar', '/ai', '/progress', '/settings', '/admin'],
    },
    sitemap: 'https://syllolb.vercel.app/sitemap.xml',
  }
}
