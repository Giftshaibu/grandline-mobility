import { ManagedSiteImage } from "@grandline/ui/site-images";
import { apiBaseUrl } from "../lib/config";
export function MarketplaceHero({
  title,
  description,
  slot = "home-hero",
  children,
}: {
  title: string;
  description: string;
  slot?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="marketplace-hero">
      <ManagedSiteImage baseUrl={apiBaseUrl} app="mobility" slot={slot} priority />
      <div className="hero-shade" />
      <div className="wrap market-hero-content">
        <p className="product-label">GRANDLINE · MALAWI</p>
        <h1>{title}</h1>
        <p>{description}</p>
        {children}
      </div>
    </section>
  );
}
