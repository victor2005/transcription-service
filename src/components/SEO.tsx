import { useEffect } from "react";

interface SEOProps {
  title: string;
  description: string;
  image?: string;
  structuredData?: Record<string, any>;
}

export const SEO = ({ title, description, image, structuredData }: SEOProps) => {
  useEffect(() => {
    const setMeta = (name: string, content: string, attr: 'name' | 'property' = 'name') => {
      let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, name);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    document.title = title;
    setMeta('description', description);

    // OpenGraph
    setMeta('og:title', title, 'property');
    setMeta('og:description', description, 'property');
    setMeta('og:type', 'website', 'property');
    if (image) setMeta('og:image', image, 'property');

    // Twitter
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', title);
    setMeta('twitter:description', description);
    if (image) setMeta('twitter:image', image);

    // Canonical
    const href = window.location.href;
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', href);

    // Structured Data
    let script = document.head.querySelector<HTMLScriptElement>('script[data-seo-ldjson]');
    if (script) script.remove();
    if (structuredData) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.dataset.seoLdjson = 'true';
      script.text = JSON.stringify(structuredData);
      document.head.appendChild(script);
    }
  }, [title, description, image, structuredData]);

  return null;
};
