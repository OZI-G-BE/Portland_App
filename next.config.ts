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
      {
        protocol: "https",
        hostname: "www.alcadrain.com",
        port: "",
        pathname: "/images/stories/virtuemart/product/**",
      },
      {
        protocol: "https",
        hostname: "alcaplast.net.ua",
        port: "",
        pathname: "/image/cache/catalog/**",
      },
      {
        protocol: "https",
        hostname: "data.sanitino.eu",
        port: "",
        pathname: "/PRODUCT-82129/**",
      },
      {
        protocol: "https",
        hostname: "api.siko.sk",
        port: "",
        pathname: "/medias/**",
      },
      {
        protocol: "https",
        hostname: "avatars.mds.yandex.net",
        port: "",
        pathname: "/get-mpic/**",
      },
      {
        protocol: "https",
        hostname: "omnisan.storage.yandexcloud.net",
        port: "",
        pathname: "/4/crop/webp/900/netcat_files/multifile/553/29818/**",
      },
      {
        protocol: "https",
        hostname: "pub-4ba5a18b3b324dc4b84dee724ae4a8c5.r2.dev",
        port: "",
        pathname: "/WCs/**",
      },
    ]

  ,

}
}
export default nextConfig;
