import { useState } from "react";
import Login from "./Login";
import Signup from "./Signup";
import AddTenant from "./AddTenant";
import Dashboard from "./Dashboard";
import SetBeds from "./SetBeds";
import { auth } from "./firebase";
import { signOut } from "firebase/auth";
import "./App.css";

function App() {
  const [page, setPage] = useState("login");
  const [loggedIn, setLoggedIn] = useState(false);

  // 🔹 Logout handler
  function handleLogout() {
    signOut(auth);
    setLoggedIn(false);
    setPage("login");
  }

  // 🔹 Login / Signup
  if (!loggedIn) {
    if (page === "login") {
      return (
        <Login
          onLogin={() => setLoggedIn(true)}
          goToSignup={() => setPage("signup")}
        />
      );
    }

    if (page === "signup") {
      return (
        <Signup
          goToLogin={() => setPage("login")}
          onSignupComplete={() => setLoggedIn(true)}
        />
      );
    }
  }

  // 🔹 After login → MVP UI
  return (
    <div className="app-wrapper">
      {/* TOP BAR */}
      <div className="top-bar">
        <h2 className="app-title">PG Management Dashboard</h2>

        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>

      {/* OWNER SETS TOTAL BEDS */}
      <SetBeds />

      <hr className="section-divider" />

      {/* REAL-TIME DASHBOARD */}
      <Dashboard />

      <hr className="section-divider" />

      {/* ADD TENANT */}
      <AddTenant />
    </div>
  );
}

export default App;
