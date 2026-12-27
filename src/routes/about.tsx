import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { StoreLayout } from "@/components/store-layout";
import { meta } from "@/lib/catalog";

export const Route = createFileRoute("/about")({
  head: () =>
    meta(
      "Our studio",
      "Clothing, objects, and a space for your imagination. Get to know Im Panda Shop.",
    ),
  component: About,
});
function About() {
  return (
    <StoreLayout>
      <article className="page-width about-content">
        <img src="/art/panda.webp" alt="The Im Panda Shop mascot waving" fetchPriority="high" />
        <div>
          <span className="eyebrow">Our studio</span>
          <h1>
            Meet the <em>panda.</em>
          </h1>
          <p>
            It’s the tee you reach for after laundry day. The mug you always pick, even when every
            other one is clean.
          </p>
          <p>
            At Im Panda Shop, we design clothes and everyday objects around those little favorites.
            Our panda brings a playful touch to the pieces we make.
          </p>
          <p>
            Working on a design of your own? Our digital mockups let you see how it looks on a real
            object before you print.
          </p>
          <Link to="/shop" className="primary-button">
            Explore the shop <ArrowUpRight size={18} />
          </Link>
        </div>
      </article>
    </StoreLayout>
  );
}
