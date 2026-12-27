import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Layers } from "lucide-react";
import { StoreLayout } from "@/components/store-layout";
import { ProductCard } from "@/components/saved";
import { readCatalog } from "@/lib/catalog.functions";
import { meta } from "@/lib/catalog";

export const Route = createFileRoute("/")({
  head: () =>
    meta(
      "Clothing, objects & design mockups",
      "Discover panda-inspired clothing, everyday objects and digital design mockups from Im Panda Shop.",
    ),
  component: Home,
});
const slides = [
  {
    kind: "clothing",
    name: "Clothing",
    tag: "The Panda Edit",
    title: "Everyday,",
    line: "with a ",
    accent: "twist.",
    description:
      "Playful clothing, everyday objects and creative mockups with a little panda personality.",
    image: "panda",
    alt: "A winking panda waving in a bright orange hoodie",
  },
  {
    kind: "objects",
    name: "Objects",
    tag: "Everyday objects",
    title: "A little",
    line: "more ",
    accent: "joy.",
    description: "Give your coffee break some company with playful pieces for your desk and home.",
    image: "card-1",
    alt: "Panda mug with a bright orange handle",
  },
  {
    kind: "mockups",
    name: "Mockups",
    tag: "Creative tools",
    title: "Big ideas,",
    line: "made ",
    accent: "real.",
    description: "Try your next design on a tee, mug or tote with digital mockups from the studio.",
    image: "card-2",
    alt: "Two canvas tote bag mockups",
  },
] as const;
function Spark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" fill="currentColor">
      <path d="M20 0C23 14 26 17 40 20C26 23 23 26 20 40C17 26 14 23 0 20C14 17 17 14 20 0" />
    </svg>
  );
}
function Hero() {
  const [index, setIndex] = useState(0);
  const start = useRef<number | null>(null);
  const slide = slides[index]!;
  function step(delta: number) {
    setIndex((i) => (i + delta + slides.length) % slides.length);
  }
  return (
    <section
      aria-label="Studio highlights"
      aria-roledescription="carousel"
      className={"hero page-width slide-" + index}
      onTouchStart={(e) => {
        start.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const delta = (start.current ?? 0) - (e.changedTouches[0]?.clientX ?? 0);
        if (start.current !== null && Math.abs(delta) > 70) step(Math.sign(delta));
        start.current = null;
      }}
    >
      <div key={slide.image} className="hero-art">
        <img src={"/art/" + slide.image + ".webp"} alt={slide.alt} fetchPriority="high" />
        <span className="star-one">
          <Spark />
        </span>
        <span className="star-two">
          <Spark />
        </span>
        <svg
          className="rays"
          viewBox="0 0 80 76"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M9 47l22 6M24 12l22 26M63 5l-1 23" />
        </svg>
      </div>
      <div className="hero-content" aria-live="polite">
        <div key={index} className="hero-copy">
          <span className="hero-tag glass">
            <Spark />
            {slide.tag}
          </span>
          <h1>
            {slide.title}
            <br />
            {slide.line}
            <em>
              {slide.accent}
              <svg viewBox="0 0 230 18" aria-hidden="true">
                <path
                  d="M4 15Q95 -3 224 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>
            </em>
          </h1>
          <p>{slide.description}</p>
          <div className="hero-buttons">
            <Link to="/shop" search={index ? { kind: slide.kind } : {}} className="primary-button">
              {index ? "Shop " + slide.name.toLowerCase() : "Shop all"} <ArrowRight size={19} />
            </Link>
            {index !== 2 ? (
              <Link to="/shop" search={{ kind: "mockups" }} className="secondary-button glass">
                <Layers size={17} />
                Mockups
              </Link>
            ) : (
              <Link to="/about" className="secondary-button glass">
                Our studio <ArrowUpRight size={17} />
              </Link>
            )}
          </div>
        </div>
      </div>
      <div className="slide-nav">
        <button aria-label="Previous slide" className="glass icon-button" onClick={() => step(-1)}>
          <ChevronLeft />
        </button>
        {slides.map((s, i) => (
          <button
            key={s.kind}
            aria-label={"Show " + s.tag}
            className="slide-dot"
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
          />
        ))}
        <button aria-label="Next slide" className="glass icon-button" onClick={() => step(1)}>
          <ChevronRight />
        </button>
      </div>
      <Link to="/shop" search={{ kind: slide.kind }} className="hero-link glass">
        <img src={"/art/card-" + index + ".webp"} alt="" />
        <span>
          <small>Explore</small>
          {slide.name}
        </span>
        <ArrowUpRight size={20} />
      </Link>
    </section>
  );
}
function Home() {
  const { data, isError, refetch } = useQuery({
    queryKey: ["catalog", "home"],
    queryFn: () => readCatalog({ data: {} }),
    retry: 1,
  });
  const featured = data?.products.filter((p) => p.featured) ?? [];
  const pieces = featured.length ? featured : (data?.products ?? []);
  return (
    <StoreLayout>
      <Hero />
      <section className="page-width collection-section">
        <div className="section-head">
          <h2>
            Shop by category <Spark />
          </h2>
          <Link to="/shop" className="text-link">
            View all <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="collection-grid">
          {slides.map((s, i) => (
            <Link key={s.kind} className="collection-card" to="/shop" search={{ kind: s.kind }}>
              <img src={"/art/card-" + i + ".webp"} alt="" />
              <span className="glass">
                {s.name}
                <ArrowUpRight size={20} />
              </span>
            </Link>
          ))}
        </div>
      </section>
      {isError && (
        <div className="empty-state">
          The latest pieces couldn’t load.{" "}
          <button className="text-link" onClick={() => void refetch()}>
            Try again
          </button>
        </div>
      )}
      {pieces.length > 0 && (
        <section className="page-width collection-section">
          <div className="section-head">
            <h2>
              {featured.length ? "Studio picks" : "New arrivals"} <Spark />
            </h2>
            <Link to="/shop" className="text-link">
              Shop all <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className="product-grid">
            {pieces.slice(0, 4).map((p) => (
              <ProductCard product={p} key={p.id} />
            ))}
          </div>
        </section>
      )}
      <section className="page-width studio-band">
        <img src="/art/mark.svg" alt="" />
        <h2>Behind the panda</h2>
        <Link className="secondary-button glass" to="/about">
          Our story <ArrowUpRight size={17} />
        </Link>
      </section>
    </StoreLayout>
  );
}
