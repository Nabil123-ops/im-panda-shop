import { Link, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ReactNode } from "react";
import { LayoutDashboard, Shirt, Shapes, ArrowUpRight, ShieldCheck, LogOut } from "lucide-react";
import { SignInButton, SignOutButton, ManageAccountButton } from "@lovable.dev/lovable-auth-js";
import { lovable } from "@/integrations/lovable-client";
import { Brand } from "@/components/store-layout";
import { readAdmin } from "@/lib/catalog.functions";
import hero from "@/assets/studio-still-life.jpg.asset.json";
export function AdminGate({
  children,
  errorDescription,
}: {
  children: ReactNode;
  errorDescription?: string;
}) {
  const { data: session, isPending } = lovable.auth.useSession();
  const router = useRouter();
  const [error, setError] = useState("");
  const read = useServerFn(readAdmin);
  const access = useQuery({
    queryKey: ["admin", "access", session?.user.id],
    queryFn: () => read({ data: {} }),
    enabled: !!session,
    retry: false,
  });
  if (isPending) return <div className="loading-box">Opening your studio…</div>;
  if (!session)
    return (
      <div className="login-page">
        <div className="login-art">
          <img src={hero.url} alt="A considered clothing and objects studio" />
        </div>
        <div className="login-content">
          <Brand />
          <span className="eyebrow text-primary mt-12">THE STUDIO, BEHIND THE SCENES</span>
          <h1>
            A space for
            <br />
            <em>your good things.</em>
          </h1>
          <p>
            Sign in to manage your products, curate your categories, and bring your collection to
            life. Access is reserved for the store owner and invited administrators.
          </p>
          <SignInButton
            client={lovable.auth}
            callbackURL="/admin"
            errorCallbackURL="/admin"
            locale="en"
            onSignedIn={() => void router.invalidate()}
            onError={(e) => setError(e.message)}
          >
            <button className="primary-button">
              Sign in to your studio <ArrowUpRight size={16} />
            </button>
          </SignInButton>
          {(error || errorDescription) && (
            <p role="alert" className="form-error">
              Sign-in did not complete. {error || errorDescription}
            </p>
          )}
          <Link to="/" className="text-link mt-8">
            Back to the storefront
          </Link>
        </div>
      </div>
    );
  if (access.isPending) return <div className="loading-box">Checking studio access…</div>;
  if (access.isError)
    return (
      <div className="login-content min-h-screen">
        <Brand />
        <h1>Private studio.</h1>
        <p role="alert">{access.error.message}</p>
        <p>
          You’re signed in as {session.user.name ?? session.user.email ?? "a studio user"}. Only
          accounts with an administrator role can manage this collection.
        </p>
        <button className="text-link mb-5" onClick={() => void access.refetch()}>
          Check access again
        </button>
        <Link to="/" className="primary-button">
          Return to the storefront
        </Link>
        <SignOutButton client={lovable.auth} callbackURL="/" onError={(e) => setError(e.message)}>
          <button className="text-link mt-6">Sign out</button>
        </SignOutButton>
        {error && <p className="form-error">{error}</p>}
      </div>
    );
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Brand />
        <span className="eyebrow text-muted-foreground mb-5">STUDIO WORKSPACE</span>
        <nav className="admin-nav" aria-label="Administration">
          <Link to="/admin" activeOptions={{ exact: true }} activeProps={{ className: "active" }}>
            <LayoutDashboard />
            Overview
          </Link>
          <Link to="/admin/products" activeProps={{ className: "active" }}>
            <Shirt />
            Products
          </Link>
          <Link to="/admin/categories" activeProps={{ className: "active" }}>
            <Shapes />
            Categories
          </Link>
        </nav>
        <div className="admin-sidebar-bottom">
          <Link to="/">
            View storefront <ArrowUpRight size={13} className="inline" />
          </Link>
          <ManageAccountButton
            client={lovable.auth}
            locale="en"
            onError={(e) => setError(e.message)}
          >
            <button className="text-left">Manage account</button>
          </ManageAccountButton>
          <SignOutButton
            client={lovable.auth}
            callbackURL="/"
            onSignedOut={() => void router.invalidate()}
            onError={(e) => setError(e.message)}
          >
            <button className="text-left flex gap-2 items-center">
              <LogOut size={14} />
              Sign out
            </button>
          </SignOutButton>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <span className="flex items-center gap-2">
            <ShieldCheck size={15} className="text-primary" /> YOUR PRIVATE STUDIO
          </span>
          <div className="flex gap-4 items-center">
            <Link to="/" className="text-muted-foreground">
              Storefront <ArrowUpRight size={12} className="inline" />
            </Link>
            <span className="max-w-40 truncate">
              {session.user.name ?? session.user.email ?? "Administrator"}
            </span>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
