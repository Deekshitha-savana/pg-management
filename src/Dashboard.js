import { useEffect, useState } from "react";
import { db, auth } from "./firebase";
import {
  collection,
  onSnapshot,
  query,
  where,
  doc,
  onSnapshot as onDocSnapshot
} from "firebase/firestore";

import "./Dashboard.css";



function Dashboard() {
  const [tenants, setTenants] = useState([]);
  const [totalBeds, setTotalBeds] = useState(0);

  /* ================================
     🔔 SEND WHATSAPP REMINDER (HTTP)
  ================================= */
  const sendReminder = async ({ phone, name }) => {
    const formattedPhone = phone.startsWith("+91")
      ? phone
      : `+91${phone}`;

    const response = await fetch(
      "https://us-central1-pg-manager-57e05.cloudfunctions.net/sendManualReminder",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          phone: formattedPhone,
          name
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to send reminder");
    }

    return data;
  };

  /* ================================
     🔥 REAL-TIME FIRESTORE DATA
  ================================= */
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    // Tenants (owner-wise)
    const tenantQuery = query(
      collection(db, "tenants"),
      where("ownerId", "==", user.uid)
    );

    const unsubTenants = onSnapshot(tenantQuery, (snapshot) => {
      const list = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data()
      }));
      setTenants(list);
    });

    // Bed config
    const configRef = doc(db, "pgConfig", user.uid);
    const unsubConfig = onDocSnapshot(configRef, (docSnap) => {
      if (docSnap.exists()) {
        setTotalBeds(docSnap.data().totalBeds);
      }
    });

    return () => {
      unsubTenants();
      unsubConfig();
    };
  }, []);

  /* ================================
     🔢 CALCULATIONS
  ================================= */
  const occupiedBeds = tenants.length;
  const vacantBeds = totalBeds - occupiedBeds;
  const today = new Date();

  const overdueCount = tenants.filter((t) => {
    const due = t.dueDate?.toDate();
    return due && today > due && t.rentStatus === "unpaid";
  }).length;

  const sortedTenants = [...tenants].sort((a, b) => {
    const aOverdue =
      a.dueDate?.toDate() < today && a.rentStatus === "unpaid";
    const bOverdue =
      b.dueDate?.toDate() < today && b.rentStatus === "unpaid";
    return bOverdue - aOverdue;
  });

  /* ================================
     🖥️ UI
  ================================= */
  return (
    <div className="dashboard-container">
      <h3 className="dashboard-title">PG Overview</h3>

      {/* Occupancy Health */}
      <p style={{ marginBottom: "12px", color: "var(--text-muted)" }}>
        Occupancy Health:{" "}
        <strong>
          {totalBeds === 0
            ? "Not configured"
            : occupiedBeds / totalBeds > 0.8
            ? "High 🔥"
            : occupiedBeds / totalBeds > 0.5
            ? "Moderate 🙂"
            : "Low 🟢"}
        </strong>
      </p>

      {/* Low bed warning */}
      {totalBeds > 0 && vacantBeds <= 2 && (
        <div
          style={{
            background: "#fff7ed",
            padding: "10px",
            borderRadius: "10px",
            marginBottom: "15px",
            color: "#9a3412"
          }}
        >
          ⚠️ Only {vacantBeds} beds left!
        </div>
      )}

      {/* Summary cards */}
      <div className="card-row">
        <div className="summary-card total">
          <h4>Total Beds</h4>
          <p>{totalBeds}</p>
        </div>

        <div className="summary-card occupied">
          <h4>Occupied</h4>
          <p>{occupiedBeds}</p>
        </div>

        <div className="summary-card vacant">
          <h4>Vacant</h4>
          <p>{vacantBeds}</p>
        </div>

        <div className="summary-card overdue">
          <h4>Overdue</h4>
          <p>{overdueCount}</p>
        </div>
      </div>

      {/* ================================
          🔔 BULK REMINDER BUTTON
      ================================= */}
      <button
        style={{
          padding: "10px 16px",
          background: "#2563eb",
          color: "#fff",
          border: "none",
          borderRadius: "8px",
          margin: "20px 0",
          cursor: "pointer"
        }}
        onClick={async () => {
          try {
            const unpaidTenants = tenants.filter(
              (t) => t.rentStatus === "unpaid"
            );

            for (const t of unpaidTenants) {
              await sendReminder({
                phone: t.phone,
                name: t.name
              });
            }

            alert("✅ WhatsApp reminders sent to ALL unpaid tenants!");
          } catch (err) {
            console.error(err);
            alert("❌ Failed to send bulk reminders");
          }
        }}
      >
        🔔 Send Reminder to ALL Unpaid Tenants
      </button>

      {/* ================================
          👥 TENANTS GRID
      ================================= */}
      <div className="tenants-section">
        <h3>Tenants</h3>

        <div className="tenants-grid">
          {sortedTenants.map((t) => {
            const due = t.dueDate?.toDate();
            const isOverdue =
              due && today > due && t.rentStatus === "unpaid";

            return (
              <div
                key={t.id}
                className={`tenant-card 
                  ${isOverdue ? "tenant-overdue" : ""}
                  ${t.rentStatus === "paid" ? "tenant-paid" : "tenant-unpaid"}
                `}
              >
                <div className="tenant-header">
                  <div className="tenant-name">{t.name}</div>
                  <span
                    className={`rent-badge ${
                      isOverdue ? "badge-overdue" : "badge-normal"
                    }`}
                  >
                    {isOverdue ? "OVERDUE" : t.rentStatus.toUpperCase()}
                  </span>
                </div>

                <div className="tenant-info">
                  <div>📞 {t.phone}</div>
                  <div>🛏 Room {t.room} · Bed {t.bed}</div>
                  <div>💰 ₹{t.rent}</div>
                  <div>📅 {due ? due.toDateString() : "N/A"}</div>
                </div>

                {/* Individual reminder */}
                {t.rentStatus === "unpaid" && (
                  <button
                    className="reminder-btn"
                    onClick={async () => {
                      try {
                        await sendReminder({
                          phone: t.phone,
                          name: t.name
                        });
                        alert("✅ WhatsApp reminder sent!");
                      } catch (err) {
                        console.error(err);
                        alert("❌ Failed to send reminder");
                      }
                    }}
                  >
                    🔔 Send Reminder
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
