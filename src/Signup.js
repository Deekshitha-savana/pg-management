import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "./firebase";

function Signup({ goToLogin, onSignupComplete }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSignup(e) {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Email and password are required");
      return;
    }

    try {
      setLoading(true);
      await createUserWithEmailAndPassword(auth, email, password);
      setLoading(false);
      // user is already authenticated — go straight to dashboard
      onSignupComplete();
    } catch (err) {
      setLoading(false);
      setError(err.message || "Failed to create account");
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="app-logo">
          PG<span>Manager</span>
        </div>
        <h3>Create Owner Account</h3>
        <p className="auth-subtitle">Manage rooms, tenants, and rent easily</p>

        <form onSubmit={handleSignup}>
          {error && <div style={{ color: "#dc2626", marginBottom: "10px", fontSize: "14px" }}>❌ {error}</div>}
          
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            placeholder="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button disabled={loading}>{loading ? "Creating..." : "Create Account"}</button>
        </form>

        <p className="auth-switch">
          Already have an account?
          <button onClick={goToLogin}> Login</button>
        </p>
      </div>
    </div>
  );
}

export default Signup;
