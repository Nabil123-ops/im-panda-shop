import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from "./ui/dialog";

type Account = {
  mode: "provider" | "studio";
  email?: string | null;
  salt?: string;
  images?: boolean;
};
export function useStudio() {
  return useQuery({
    queryKey: ["studio-session"],
    queryFn: async () => {
      const r = await fetch("/api/studio", { cache: "no-store" });
      if (!r.ok) throw new Error("Studio unavailable.");
      return (await r.json()) as Account;
    },
    retry: 1,
    staleTime: 30000,
    refetchInterval: 120000,
  });
}
// Run the password KDF on the device so a free-tier Worker can validate the proof.
// Treat the result as a password. It is only sent over HTTPS and is never stored.
async function derive(password: string, salt: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 600000, hash: "SHA-256" },
    key,
    256,
  );
  return Array.from(new Uint8Array(bits), (x) => x.toString(16).padStart(2, "0")).join("");
}
async function submitStudio(data: object) {
  const r = await fetch("/api/studio", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!r.ok)
    throw new Error(
      r.status === 401
        ? "Check your email and password. After eight attempts, wait ten minutes."
        : "Unable to reach the studio. Refresh and try again.",
    );
}
export function StudioForm({ account, change = false }: { account: Account; change?: boolean }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [show, setShow] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      if (!account.salt) throw new Error("The studio account has not been configured.");
      const proof = await derive(String(f.get("password")), account.salt);
      const email = change ? account.email : String(f.get("email"));
      if (change) {
        const salt = crypto.randomUUID().replaceAll("-", "");
        if (f.get("new") !== f.get("confirm"))
          throw new Error("The two new passwords don’t match.");
        if (f.get("new") === f.get("password")) throw new Error("Choose a different password.");
        await submitStudio({
          op: "change",
          email,
          proof,
          salt,
          next: await derive(String(f.get("new")), salt),
        });
      } else await submitStudio({ op: "login", email, proof });
      location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="studio-login" method="post">
      {!change && (
        <label>
          Email address
          <div>
            <Mail />
            <input
              required
              type="email"
              name="email"
              autoComplete="username"
              placeholder="you@example.com"
              maxLength={254}
            />
          </div>
        </label>
      )}
      <label>
        {change ? "Current password" : "Password"}
        <div>
          <LockKeyhole />
          <input
            required
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            maxLength={256}
          />
          <button
            type="button"
            aria-label={show ? "Hide password" : "Show password"}
            onClick={() => setShow(!show)}
          >
            {show ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </label>
      {change && (
        <>
          {["new", "confirm"].map((name) => (
            <label key={name}>
              {name === "new" ? "New password" : "Confirm new password"}
              <div>
                <KeyRound />
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  name={name}
                  minLength={12}
                  maxLength={256}
                  placeholder="At least 12 characters"
                />
              </div>
            </label>
          ))}
        </>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="primary-button">
        {busy ? (
          <LoaderCircle className="animate-spin" />
        ) : change ? (
          "Change password"
        ) : (
          "Sign in to your studio"
        )}
        <ArrowRight size={18} />
      </button>
    </form>
  );
}
export function StudioSecurity({ account }: { account: Account }) {
  return (
    <Dialog>
      <DialogTrigger className="text-left">Change password</DialogTrigger>
      <DialogContent>
        <DialogTitle>Change password</DialogTitle>
        <DialogDescription>This will sign you out on every device.</DialogDescription>
        <StudioForm account={account} change />
      </DialogContent>
    </Dialog>
  );
}
export async function signOut() {
  await submitStudio({ op: "logout" });
  location.replace("/admin");
}
