import { absoluteSiteUrl } from "@/app/lib/site-url";

export default function SiteStructuredData() {
  const url = absoluteSiteUrl("/");
  const publisherId = `${url}#organization`;
  const brand = { name: "Neelofar", alternateName: "نیلوفر", url };
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${url}#website`,
        ...brand,
        inLanguage: ["fa", "en"],
        publisher: { "@id": publisherId },
      },
      {
        "@type": "Organization",
        "@id": publisherId,
        ...brand,
        logo: absoluteSiteUrl("/logo.png"),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
