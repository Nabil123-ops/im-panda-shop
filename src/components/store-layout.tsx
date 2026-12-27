import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { useState, useEffect, type ReactNode } from "react";
import { ArrowUpRight, Search, UserRound, Menu, X } from "lucide-react";
import { SavedDialog } from "./saved";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
export function Brand() {
  return (
    <Link to="/" className="brand">
      <img src="/art/mark.svg" alt="" width="44" height="39" />
      <span>Im Panda Shop</span>
    </Link>
  );
}
export function StoreLayout({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false),
    [search, setSearch] = useState(false),
    [q, setQ] = useState("");
  const router = useRouter();
  const activeKind = useRouterState({ select: (s) => s.location.search.kind });
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <>
      <header className="store-header">
        <div className="page-width">
          <Brand />
          <nav className="store-nav" aria-label="Main navigation">
            <Link to="/" activeOptions={{ exact: true }} activeProps={{ className: "current" }}>
              Home
            </Link>
            <Link
              to="/shop"
              activeOptions={{ exact: true, includeSearch: false }}
              activeProps={{ className: activeKind ? "" : "current" }}
            >
              Shop all
            </Link>
            <Link to="/shop" search={{ kind: "clothing" }} activeProps={{ className: "current" }}>
              Clothing
            </Link>
            <Link to="/shop" search={{ kind: "objects" }} activeProps={{ className: "current" }}>
              Objects
            </Link>
            <Link to="/shop" search={{ kind: "mockups" }} activeProps={{ className: "current" }}>
              Mockups
            </Link>
            <Link to="/about" activeProps={{ className: "current" }}>
              Our studio
            </Link>
          </nav>
          <div className="header-actions">
            <button
              className="icon-button"
              aria-label="Search products"
              onClick={() => setSearch(true)}
            >
              <Search />
            </button>
            <SavedDialog />
            <Link className="icon-button" to="/admin" preload={false} aria-label="Studio sign-in">
              <UserRound />
            </Link>
            <button
              className="icon-button menu-button"
              aria-label={menu ? "Close menu" : "Open menu"}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
        {menu && (
          <nav className="mobile-nav" aria-label="Mobile navigation">
            <Link to="/" onClick={() => setMenu(false)}>
              Home
            </Link>
            <Link to="/shop" onClick={() => setMenu(false)}>
              Shop all
            </Link>
            <Link to="/shop" search={{ kind: "clothing" }} onClick={() => setMenu(false)}>
              Clothing
            </Link>
            <Link to="/shop" search={{ kind: "objects" }} onClick={() => setMenu(false)}>
              Objects
            </Link>
            <Link to="/shop" search={{ kind: "mockups" }} onClick={() => setMenu(false)}>
              Mockups
            </Link>
            <Link to="/about" onClick={() => setMenu(false)}>
              Our studio
            </Link>
          </nav>
        )}
      </header>
      <main data-testid={ready ? "store-ready" : "store-loading"}>{children}</main>
      <footer className="store-footer page-width">
        <div className="footer-top">
          <div>
            <Brand />
            <p>
              Clothing, objects and digital mockups.
              <br />
              Made with a little panda personality.
            </p>
          </div>
          <div className="footer-links">
            <div>
              <span className="eyebrow">Explore</span>
              <Link to="/shop">Shop all</Link>
              <Link to="/shop" search={{ kind: "clothing" }} activeProps={{ className: "current" }}>
                Clothing
              </Link>
              <Link to="/shop" search={{ kind: "objects" }}>
                Objects
              </Link>
              <Link to="/shop" search={{ kind: "mockups" }} activeProps={{ className: "current" }}>
                Mockups
              </Link>
            </div>
            <div>
              <span className="eyebrow">The studio</span>
              <Link to="/about">Our story</Link>
              <Link to="/admin" preload={false}>
                Studio administration <ArrowUpRight size={12} className="inline" />
              </Link>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Im Panda Shop</span>
          <span>EVERYDAY, WITH A TWIST.</span>
        </div>
      </footer>
      <Dialog open={search} onOpenChange={setSearch}>
        <DialogContent>
          <DialogTitle className="font-serif text-3xl font-normal">Search the shop</DialogTitle>
          <DialogDescription>Search clothing, objects, and design mockups.</DialogDescription>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(false);
              void router.navigate({ to: "/shop", search: { q: q.trim() } });
            }}
            className="search-bar"
          >
            <input
              className="search-input"
              aria-label="Search the collection"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              maxLength={120}
              placeholder="What are you looking for?"
            />
            <button className="primary-button" type="submit">
              <Search size={17} />
              <span className="sr-only">Search</span>
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
