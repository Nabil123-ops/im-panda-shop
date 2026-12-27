import { StudioForm, StudioSecurity, signOut, useStudio } from "./studio-login";
import { Link, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ReactNode } from "react";
import { LayoutDashboard, Shirt, Shapes, ArrowUpRight, ShieldCheck, LogOut } from "lucide-react";
import { SignInButton, SignOutButton, ManageAccountButton } from "@lovable.dev/lovable-auth-js";
import { lovable } from "@/integrations/lovable-client";
import { Brand } from "@/components/store-layout";
import { readAdmin } from "@/lib/catalog.functions";

export function AdminGate({
  children,
  errorDescription,
}: {
  children: ReactNode;
  errorDescription?: string;
}) {
  const provider = lovable.auth.useSession();
  const studio = useStudio();
  const account = studio.data;
  const local = account?.mode === "studio";
  const session = local
    ? account.email
      ? { user: { name: null, email: account.email, id: account.email } }
      : null
    : provider.data;
  const isPending = studio.isPending || (!local && provider.isPending);
  const router = useRouter();
  const [error, setError] = useState("");
  const read = useServerFn(readAdmin);
  const access = useQuery({
    queryKey: ["admin", "access", session?.user.id],
    queryFn: () => read({ data: {} }),
    enabled: !!session && !!account,
    retry: false,
  });
  const logout = (
    <button
      className="text-left flex gap-2 items-center"
      onClick={() => void signOut().catch(() => setError("Could not sign out. Try again."))}
    >
      <LogOut size={14} />
      Sign out
    </button>
  );
  if (studio.isError)
    return (
      <div className="empty-state">
        <Brand />
        <h2>Studio unavailable</h2>
        <button className="primary-button" onClick={() => void studio.refetch()}>
          Try again
        </button>
      </div>
    );
  if (isPending) return <div className="loading-box">Opening your studio…</div>;
  if (!session)
    return (
      <div className="login-page">
        <div className="login-art">
          <img src="/art/panda.webp" alt="Our studio panda" />
        </div>
        <div className="login-content">
          <Brand />
          <span className="eyebrow text-primary mt-12">STORE ADMINISTRATION</span>
          <h1>
            Welcome to
            <br />
            <em>your studio.</em>
          </h1>
          <p>
            Manage products, organize categories and publish new pieces. Only the owner and invited
            administrators can sign in.
          </p>
          {local ? (
            <StudioForm account={account} />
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
                Sign in to your studio <ArrowUpRight size={16} />
              </button>
            </SignInButton>
          )}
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
        {local ? (
          logout
        ) : (
          <SignOutButton client={lovable.auth} callbackURL="/" onError={(e) => setError(e.message)}>
            <button className="text-link mt-6">Sign out</button>
          </SignOutButton>
        )}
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
          {local ? (
            <>
              <StudioSecurity account={account} />
              {logout}
            </>
          ) : (
            <>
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
            </>
          )}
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
        {local && !account.images && (
          <aside className="storage-note">
            <span />
            Image uploads are pending R2 activation. You can create categories and save product
            drafts.
          </aside>
        )}
        {children}
      </main>
    </div>
  );
}
