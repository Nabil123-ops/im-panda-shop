import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { StoreLayout } from "@/components/store-layout";
import { meta } from "@/lib/catalog";
import hero from "@/assets/studio-still-life.jpg.asset.json";
export const Route = createFileRoute("/about")({
  head: () =>
    meta(
      "Our studio",
      "Clothing, objects, and a space for your imagination. Get to know Thread & Object.",
    ),
  component: About,
});
function About() {
  return (
    <StoreLayout>
      <div className="page-width">
        <article className="about-content">
          <span className="eyebrow text-primary">THE THREAD THAT CONNECTS IT ALL</span>
          <h1>
            Everyday things.
            <br />
            <em>Extraordinary possibilities.</em>
          </h1>
          <p>
            Thread & Object is a meeting place for what you wear, what you surround yourself with,
            and what you imagine. Clothing, mugs, and creative mockups — brought together in one
            considered collection.
          </p>
          <img
            src={hero.url}
            alt="The Thread & Object clothing and objects studio edit"
            fetchPriority="high"
          />
          <p>
            We believe a good starting point makes all the difference. An everyday piece that feels
            like you. An object that belongs in your routine. A blank canvas that helps an idea take
            shape.
          </p>
          <p>
            Our collection is taking shape. When the first pieces arrive, you’ll find them here —
            alongside the tools to make something of your own.
          </p>
          <Link to="/shop" className="text-link">
            Explore the collection <ArrowUpRight size={16} />
          </Link>
        </article>
      </div>
    </StoreLayout>
  );
}
