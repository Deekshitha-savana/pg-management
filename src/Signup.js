import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "./firebase";

function Signup({ goToLogin, onSignupComplete }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSignup(e) {
    e.preventDefault();

    await createUserWithEmailAndPassword(auth, email, password);

    // user is already authenticated — go straight to dashboard
    onSignupComplete();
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
          <input
            placeholder="Email"
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            placeholder="Password"
            type="password"
            onChange={(e) => setPassword(e.target.value)}
          />

          <button>Create Account</button>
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
