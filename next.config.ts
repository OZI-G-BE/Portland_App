import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */

  images: {
    // remotePatterns: [new URL('https://www.jaquar.com/images/thumbs/**')],

   
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'www.jaquar.com',
        port: '',
        pathname: '/images/thumbs/**',
      },
      {
        protocol: 'https',
        hostname: 'global.jaquar.com',
        port: '',
        pathname: '/images/thumbs/**',

      
      },
      {
        protocol: 'https',
        hostname: 'majestic-home.co.th',
        port: '',
        pathname: '/wp-content/uploads/**',

      
      },
      {
        protocol: 'https',
        hostname: '5.imimg.com',
        port: '',
        pathname: '/data5/MY/VF/GLADMIN-5557119/**',

      
      },
      {
        protocol: 'https',
        hostname: 'www.artize.com',
        port: '',
        pathname: '/in/image/cache/catalog/2025/**',

      
      },
      {
        protocol: 'https',
        hostname: 'encrypted-tbn0.gstatic.com',
        port: '',
        pathname: '/**',

      
      },
      {
        protocol: 'https',
        hostname: 'i.dushevoi.ru',
        port: '',
        pathname: '/i/Jaquar/**',

      
      },
      {
        protocol: 'https',
        hostname: 'buildpro.store',
        port: '',
        pathname: '/cdn/shop/files/**',

      
      },
      {
        protocol: 'https',
        hostname: 'decure.in',
        port: '',
        pathname: '/cdn/shop/files/**',

      
      },
      {
        protocol: 'https',
        hostname: 'uae.jaquar.com',
        port: '',
        pathname: '/images/thumbs/**',

      
      },
      {
        protocol: 'https',
        hostname: 'www.esscobathware.com',
        port: '',
        pathname: '/image/cache/catalog/2023./**',

        
      },
      
    ]

  ,

}
}
export default nextConfig;
