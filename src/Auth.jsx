import { useState } from "react";
import { supabase } from "./supabase";

export default function Auth() {
  const [mode, setMode] = useState("login");
  const [authLoading, setAuthLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function signInWithGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (error) alert(error.message);
  }

  async function signUp() {
    setAuthLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      alert(error.message);
    } else {
      alert("Account created successfully.");
      setMode("login");
    }

    setAuthLoading(false);
  }

  async function signIn() {
    setAuthLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert(error.message);
      setAuthLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-left">
        <div className="auth-brand">
          <h1>PEN-AIs</h1>
          <span>ADVANCED WRITING ENGINE</span>
        </div>

        <div className="auth-left-content">
          <h2>The Precision of Thought.</h2>
          <p>
            Bridging the gap between traditional literary excellence and
            futuristic computational intelligence.
          </p>

          <div className="system-stats">
            <div>
              <span>NEURAL ENGINE</span>
              <b>ONLINE</b>
            </div>

            <div>
              <span>LATENCY</span>
              <b>14MS</b>
            </div>

            <div>
              <span>MODEL</span>
              <b>PEN-AIs V4</b>
            </div>

            <div>
              <span>MEMORY SYNC</span>
              <b>STABLE</b>
            </div>
          </div>
        </div>
      </section>

      <section className="auth-right">
        <div className="auth-status">
          <small>UI_REV: AI-99</small>
          <small>SECURE_LINK: ACTIVE</small>
        </div>

        <div className="auth-card">
          <h2>{mode === "login" ? "Welcome back" : "Create account"}</h2>

          <p>
            {mode === "login"
              ? "Access your digital atelier and continue your draft."
              : "Initialize your PEN-AIs workspace and begin writing."}
          </p>

          <div className="social-row">
            <button onClick={signInWithGoogle}>◎ Google</button>
          </div>

          <div className="divider">
            <span>OR EMAIL ADDRESS</span>
          </div>

          <label>IDENTIFIER</label>
          <input
            type="email"
            placeholder="name@domain.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label>ACCESS KEY</label>
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <div className="auth-options">
            <span>
              <input type="checkbox" /> Stay authenticated on this terminal
            </span>
            <button>Forgot?</button>
          </div>

          <button
            className="login-main"
            onClick={mode === "login" ? signIn : signUp}
            disabled={authLoading}
          >
            {authLoading
              ? "INITIALIZING..."
              : mode === "login"
              ? "INITIALIZE SESSION"
              : "CREATE ACCOUNT"}
          </button>

          <p className="signup-text">
            {mode === "login" ? "New to the suite?" : "Already have access?"}{" "}
            <button
              onClick={() => setMode(mode === "login" ? "signup" : "login")}
            >
              {mode === "login" ? "Create account." : "Sign in."}
            </button>
          </p>
        </div>

        <footer>© 2026 PEN-AIS SYSTEMS</footer>
      </section>
    </div>
  );
}