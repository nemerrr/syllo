import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/dashboard', '/courses', '/schedule', '/tools', '/planner', '/calendar', '/ai', '/progress', '/settings', '/onboarding', '/reset-password', '/developer', '/api'],
      },
    ],
    sitemap: 'https://www.syllolb.com/sitemap.xml',
  }
}
