import { Link, useRouter } from "@tanstack/react-router";
import { useState, useEffect, type ReactNode } from "react";
import { ArrowUpRight, Search, UserRound, Menu, X } from "lucide-react";
import { SignInButton, SignOutButton, ManageAccountButton } from "@lovable.dev/lovable-auth-js";
import { lovable } from "@/integrations/lovable-client";
import logo from "@/assets/studio-logo.jpeg.asset.json";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
export function Brand() {
  return (
    <Link to="/" className="brand">
      <img src={logo.url} alt="Thread & Object studio mark" />
      <span className="wordmark">
        thread<span>&</span>object
      </span>
    </Link>
  );
}
export function StoreLayout({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false),
    [search, setSearch] = useState(false),
    [account, setAccount] = useState(false),
    [q, setQ] = useState(""),
    [error, setError] = useState("");
  const { data: session } = lovable.auth.useSession();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <>
      <div className="announcement">THOUGHTFULLY DESIGNED. UNIQUELY YOURS.</div>
      <header className="page-width store-header">
        <Brand />
        <nav className="store-nav" aria-label="Main navigation">
          <Link to="/" activeOptions={{ exact: true }} activeProps={{ className: "active" }}>
            Home
          </Link>
          <Link to="/shop" activeProps={{ className: "active" }}>
            Shop all
          </Link>
          <Link to="/shop" search={{ kind: "clothing" }}>
            Clothing
          </Link>
          <Link to="/shop" search={{ kind: "mockups" }}>
            Mockups
          </Link>
          <Link to="/about" activeProps={{ className: "active" }}>
            Our studio
          </Link>
        </nav>
        <div className="header-actions">
          <button
            className="icon-button"
            aria-label="Search products"
            onClick={() => setSearch(true)}
          >
            <Search size={17} strokeWidth={1.5} />
          </button>
          <button
            className="icon-button"
            aria-label="Open account"
            onClick={() => setAccount(true)}
          >
            <UserRound size={17} strokeWidth={1.5} />
          </button>
          <button
            className="icon-button menu-button"
            aria-label={menu ? "Close menu" : "Open menu"}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </header>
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
          <Link to="/shop" search={{ kind: "mockups" }} onClick={() => setMenu(false)}>
            Mockups
          </Link>
          <Link to="/about" onClick={() => setMenu(false)}>
            Our studio
          </Link>
        </nav>
      )}
      <main data-testid={ready ? "store-ready" : "store-loading"}>{children}</main>
      <footer className="store-footer page-width">
        <div className="footer-top">
          <div>
            <Brand />
            <p>
              Considered clothing. Everyday objects.
              <br />A little more room for your creativity.
            </p>
          </div>
          <div className="footer-links">
            <div>
              <span className="eyebrow">Explore</span>
              <Link to="/shop">Shop all</Link>
              <Link to="/shop" search={{ kind: "clothing" }}>
                Clothing
              </Link>
              <Link to="/shop" search={{ kind: "objects" }}>
                Objects
              </Link>
              <Link to="/shop" search={{ kind: "mockups" }}>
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
          <span>© {new Date().getFullYear()} Thread & Object</span>
          <span>WEAR. CREATE. MAKE IT YOURS.</span>
        </div>
      </footer>
      <Dialog open={search} onOpenChange={setSearch}>
        <DialogContent>
          <DialogTitle className="font-serif text-3xl font-normal">
            Find something yours.
          </DialogTitle>
          <DialogDescription>Search clothing, objects, and design mockups.</DialogDescription>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(false);
              void router.navigate({ to: "/shop", search: { q: q.trim() } });
            }}
            className="flex gap-3"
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
      <Dialog open={account} onOpenChange={setAccount}>
        <DialogContent>
          <DialogTitle className="font-serif text-3xl font-normal">Your studio account</DialogTitle>
          <DialogDescription>
            {session
              ? (session.user.name ?? session.user.email ?? "Signed in")
              : "Store administration is reserved for the owner and invited staff."}
          </DialogDescription>
          {session ? (
            <div className="flex flex-col items-start gap-4">
              <Link
                to="/admin"
                preload={false}
                className="primary-button"
                onClick={() => setAccount(false)}
              >
                Open administration <ArrowUpRight size={15} />
              </Link>
              <ManageAccountButton
                client={lovable.auth}
                locale="en"
                onError={(e) => setError(e.message)}
              >
                <button className="text-link">Manage account</button>
              </ManageAccountButton>
              <SignOutButton
                client={lovable.auth}
                callbackURL="/"
                onSignedOut={() => void router.invalidate()}
                onError={(e) => setError(e.message)}
              >
                <button className="text-link">Sign out</button>
              </SignOutButton>
            </div>
          ) : (
            <SignInButton
              client={lovable.auth}
              callbackURL="/admin"
              errorCallbackURL="/admin"
              locale="en"
              onSignedIn={() => void router.invalidate()}
              onError={(e) => setError(e.message)}
            >
              <button className="primary-button">
                Sign in <ArrowUpRight size={16} />
              </button>
            </SignInButton>
          )}
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
