/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "images.beisser.cloud",
      },
    ],
  },
  async redirects() {
    return [
      { source: "/products/decking-railing/", destination: "/products/decking-railing", permanent: true },
      { source: "/products/doors/", destination: "/products/doors", permanent: true },
      { source: "/products/doors/interior-doors/", destination: "/products/doors/interior-doors", permanent: true },
      { source: "/products/doors/exterior-doors/", destination: "/products/doors/exterior-doors", permanent: true },
      { source: "/products/doors/door-hardware/", destination: "/products/doors/door-hardware", permanent: true },
      { source: "/products/engineered-wood-products/", destination: "/products/engineered-wood-products", permanent: true },
      { source: "/products/building-envelope-accessories/", destination: "/products/building-envelope-accessories", permanent: true },
      { source: "/products/lumber-panels/", destination: "/products/lumber-panels", permanent: true },
      { source: "/products/siding/", destination: "/products/siding", permanent: true },
      { source: "/products/stair-parts/", destination: "/products/stair-parts", permanent: true },
      { source: "/products/millwork/", destination: "/products/millwork", permanent: true },
      { source: "/products/windows-patio-doors/", destination: "/products/windows-patio-doors", permanent: true },
      { source: "/products/hardware-screws/", destination: "/products/hardware-screws", permanent: true },
      { source: "/company/", destination: "/about", permanent: true },
      { source: "/company/careers/", destination: "/careers", permanent: true },
      { source: "/professionals/", destination: "/pros", permanent: true },
      { source: "/locations/", destination: "/locations", permanent: true },
      // Service requests are taken by LiveEdge's public form (it replaced the Gravity Forms page;
      // the live WordPress site already 301s here). Keep both spellings pointing at it.
      { source: "/service-request", destination: "https://app.beisser.cloud/service-request", permanent: true },
      { source: "/service-request/", destination: "https://app.beisser.cloud/service-request", permanent: true },
      { source: "/literature/", destination: "/resources/literature", permanent: true },
      { source: "/literature", destination: "/resources/literature", permanent: true },
      { source: "/privacy", destination: "/privacy-policy", permanent: true },
      { source: "/privacy-policy/", destination: "/privacy-policy", permanent: true },
      { source: "/contact/contact-entries/", destination: "/contact", permanent: true },
      { source: "/products/decking", destination: "/products/decking-railing", permanent: true },
      { source: "/products/windows", destination: "/products/windows-patio-doors", permanent: true },
      { source: "/products/engineered-wood", destination: "/products/engineered-wood-products", permanent: true },
      { source: "/products/lumber", destination: "/products/lumber-panels", permanent: true },
      { source: "/products/weatherization", destination: "/products/building-envelope-accessories", permanent: true },
      { source: "/products/fasteners", destination: "/products/hardware-screws", permanent: true },
      // The Bayer Built page was published under a garbled CMS filename.
      {
        source: "/brands/map-completion-map-nameadded-false-keyadded-false-logoadded-false-websiteadded-false-summaryadded-false-bodyadded-false-name-bayer-built",
        destination: "/brands/bayer-built",
        permanent: true,
      },
      // Brands we no longer carry.
      { source: "/brands/coffman", destination: "/products/stair-parts", permanent: true },
      { source: "/brands/dexter", destination: "/products/doors/door-hardware", permanent: true },
      { source: "/brands/everlast-siding", destination: "/products/siding", permanent: true },
      { source: "/brands/hylite-windows", destination: "/products/windows-patio-doors", permanent: true },
      { source: "/brands/jeld-wen", destination: "/products/doors", permanent: true },
      { source: "/brands/masonite", destination: "/products/doors", permanent: true },
      { source: "/brands/midwest-iron-doors", destination: "/products/doors/exterior-doors", permanent: true },
      { source: "/brands/pivot-doors-jeld-wen-iwp", destination: "/products/doors/exterior-doors", permanent: true },
      { source: "/brands/plygem", destination: "/products/windows-patio-doors", permanent: true },
      { source: "/brands/stallion", destination: "/products/doors", permanent: true },
      { source: "/brands/weathershield", destination: "/products/windows-patio-doors", permanent: true },
      { source: "/brands/wild-hog-railing", destination: "/products/decking-railing", permanent: true },
      // Hash-based anchor redirects — note: fragment is client-side only, so these
      // redirect the base path as a best-effort for old CMS anchor links.
      { source: "/professionals", destination: "/pros", permanent: true },
      { source: "/professionals/remodelers", destination: "/pros/remodelers", permanent: true },
      { source: "/professionals/commercial", destination: "/pros/commercial-multifamily", permanent: true },
    ];
  },
};

module.exports = nextConfig;
