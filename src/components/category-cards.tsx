import { ManagedSiteImage } from "@grandline/ui/site-images";
import { apiBaseUrl } from "../lib/config";
export function CategoryCards({
  items,
}: {
  items: readonly { slug: string; label: string; href: string }[];
}) {
  return (
    <div className="category-card-grid">
      {items.map((item) => (
        <a className="category-card" key={item.slug} href={item.href}>
          <div className="category-card-image">
            <ManagedSiteImage
              baseUrl={apiBaseUrl}
              app="mobility"
              slot={`category-${item.slug}`}
            />
          </div>
          <span>{item.label}</span>
          <span className="category-card-action">Browse category</span>
        </a>
      ))}
    </div>
  );
}
