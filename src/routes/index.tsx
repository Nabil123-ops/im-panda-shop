import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Shirt,
  Package,
  Layers,
  Fingerprint,
  Check,
} from "lucide-react";
import { StoreLayout } from "@/components/store-layout";
import { readCatalog } from "@/lib/catalog.functions";
import { meta, money } from "@/lib/catalog";
import hero from "@/assets/studio-still-life.jpg.asset.json";
import clothing from "@/assets/clothing.jpg.asset.json";
import objects from "@/assets/objects.jpg.asset.json";
import mockups from "@/assets/mockups.jpg.asset.json";
import logo from "@/assets/studio-logo.jpeg.asset.json";
const options = queryOptions({
  queryKey: ["catalog", "home"],
  queryFn: () => readCatalog({ data: {} }),
});
export const Route = createFileRoute("/")({
  head: () =>
    meta(
      "Wear. Create. Make it yours.",
      "Considered clothing, everyday objects, and thoughtful design mockups. Discover Thread & Object.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(options),
  component: Home,
  errorComponent: () => (
    <StoreLayout>
      <div className="empty-state">
        <h2>The studio is taking a moment.</h2>
        <p>We couldn’t load the collection. Please refresh to try again.</p>
        <button className="primary-button" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    </StoreLayout>
  ),
});
function Home() {
  const { data } = useSuspenseQuery(options);
  const featured = data.products.filter((p) => p.featured).slice(0, 3);
  return (
    <StoreLayout>
      <section className="hero-grid page-width">
        <div className="hero-copy">
          <span className="eyebrow">THE EVERYDAY, REIMAGINED</span>
          <h1 className="hero-title">
            Wear. Create.
            <br />
            Make it
            <br />
            <em>yours.</em>
          </h1>
          <p className="hero-description">
            Considered clothing, everyday objects, and
            <br className="hidden sm:block" /> thoughtful mockups. Good things to wear.
            <br className="hidden sm:block" /> Beautiful things to make.
          </p>
          <div className="hero-buttons">
            <Link to="/shop" className="primary-button">
              Explore the collection <ArrowUpRight size={16} />
            </Link>
            <Link to="/shop" search={{ kind: "mockups" }} className="text-link">
              Discover mockups <ArrowRight size={15} />
            </Link>
          </div>
          <div className="hero-note">
            <span className="flex -space-x-1">
              <span className="h-5 w-5 rounded-full border border-background bg-secondary flex items-center justify-center">
                <Shirt size={10} />
              </span>
              <span className="h-5 w-5 rounded-full border border-background bg-accent flex items-center justify-center">
                <Layers size={10} />
              </span>
              <span className="h-5 w-5 rounded-full border border-background bg-muted flex items-center justify-center">
                <Sparkles size={10} />
              </span>
            </span>
            <span>For the way you live. And the things you imagine.</span>
          </div>
        </div>
        <div className="hero-photo">
          <img
            src={hero.url}
            alt="Cream clothing and a ceramic mug styled on warm travertine pedestals"
            fetchPriority="high"
          />
          <span className="photo-edition">THE STUDIO EDIT / 01</span>
          <div className="photo-label">
            <div>
              <small>LESS, BUT BETTER</small>
              <p>Everyday by design.</p>
            </div>
            <ArrowUpRight size={18} strokeWidth={1} />
          </div>
        </div>
      </section>
      <div className="page-width">
        <div className="promise-strip">
          <div>
            <Shirt />
            Clothing with character
          </div>
          <div>
            <Package />
            Objects for your everyday
          </div>
          <div>
            <Layers />A canvas for your ideas
          </div>
          <div>
            <Fingerprint />
            Independently imagined
          </div>
        </div>
      </div>
      <section className="collection-section page-width">
        <div className="section-head">
          <div>
            <p className="eyebrow">FIND YOUR SOMETHING</p>
            <h2 className="section-title">
              A little of <em>what you love.</em>
            </h2>
          </div>
          <Link to="/shop" className="text-link">
            Explore all <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="collection-grid">
          {[
            {
              kind: "clothing",
              name: "The wardrobe",
              caption: "Good things to wear, on repeat.",
              image: clothing.url,
            },
            {
              kind: "objects",
              name: "Everyday objects",
              caption: "Small details. A different kind of everyday.",
              image: objects.url,
            },
            {
              kind: "mockups",
              name: "The creative toolkit",
              caption: "Your ideas. A beautiful starting point.",
              image: mockups.url,
            },
          ].map((c, i) => (
            <Link key={c.kind} to="/shop" search={{ kind: c.kind }} className="collection-card">
              <div className="collection-image">
                <img src={c.image} alt={c.name} loading="lazy" />
                <span className="collection-number">0{i + 1} / THE COLLECTION</span>
              </div>
              <div className="collection-caption">
                <div>
                  <h3>{c.name}</h3>
                  <p>{c.caption}</p>
                </div>
                <span className="round-arrow">
                  <ArrowUpRight size={15} strokeWidth={1} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <div className="page-width">
        <section className="studio-section">
          <div className="studio-art">
            <img
              src={mockups.url}
              alt="A blank shirt and mug ready for a creative idea"
              loading="lazy"
            />
            <img
              src={logo.url}
              alt="The studio's playful original character artwork"
              loading="lazy"
            />
          </div>
          <div className="studio-copy">
            <span className="eyebrow text-primary">FROM OUR STUDIO TO YOURS</span>
            <h2>
              A blank canvas.
              <br />
              <em>Endless possibilities.</em>
            </h2>
            <p>
              Some things are made to be worn. Others are made to become something new. We bring
              both together — everyday pieces and creative tools, with room for your own point of
              view.
            </p>
            <Link to="/about" className="text-link">
              Meet the studio <ArrowUpRight size={15} />
            </Link>
          </div>
        </section>
      </div>
      <section className="featured-section page-width">
        <div className="section-head">
          <div>
            <p className="eyebrow">THE CONSIDERED EDIT</p>
            <h2 className="section-title">
              Good things, <em>coming together.</em>
            </h2>
          </div>
          <Link to="/shop" className="text-link">
            Shop the edit <ArrowUpRight size={14} />
          </Link>
        </div>
        {featured.length ? (
          <div className="product-grid">
            {featured.map((p) => (
              <Link key={p.id} to="/product/$id" params={{ id: p.id }} className="product-card">
                <img src={p.image_src} alt={p.name} loading="lazy" />
                <h3>{p.name}</h3>
                <p>
                  <span>{p.kind}</span>
                  <span>{money(p.price_cents)}</span>
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-preview">
            <div>
              <span className="eyebrow text-primary">SOMETHING GOOD IS TAKING SHAPE</span>
              <h3 className="mt-3">A collection worth waiting for.</h3>
              <p>Our first pieces are on their way. Explore the studio in the meantime.</p>
            </div>
            <Link to="/about" className="text-link">
              Behind the collection <ArrowRight size={15} />
            </Link>
          </div>
        )}
        <div className="flex justify-center gap-2 mt-7 text-muted-foreground text-[10px]">
          <Check size={12} /> Thoughtful by intention. Personal by design.
        </div>
      </section>
    </StoreLayout>
  );
}
