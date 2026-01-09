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

import { updateTenant } from "./services/tenantService";

import "./Dashboard.css";



function Dashboard() {
  const [tenants, setTenants] = useState([]);
  const [totalBeds, setTotalBeds] = useState(0);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [updatingPayment, setUpdatingPayment] = useState(false);
  const [selectedTenants, setSelectedTenants] = useState([]);
  const [bulkPaymentMethod, setBulkPaymentMethod] = useState("cash");
  const [updatingBulk, setUpdatingBulk] = useState(false);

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

      // dedupe by id to avoid duplicate tenant entries
      const unique = Array.from(new Map(list.map((t) => [t.id, t])).values());
      setTenants(unique);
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

  // Monthly rent calculations
  const totalExpectedRent = tenants.reduce(
    (sum, t) => sum + (Number(t.rent) || 0),
    0
  );

  const collectedRent = tenants
    .filter((t) => t.rentStatus === "paid")
    .reduce((sum, t) => sum + (Number(t.rent) || 0), 0);

  const pendingRent = totalExpectedRent - collectedRent;

  const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });

  const openDetails = (tenant) => {
    setSelectedTenant(tenant);
    setPaymentMethod(tenant.paymentMethod || "cash");
    setIsDetailsOpen(true);
  };

  const closeDetails = () => {
    setIsDetailsOpen(false);
    setSelectedTenant(null);
  };

  const savePaymentUpdate = async () => {
    if (!selectedTenant) return;
    try {
      setUpdatingPayment(true);
      await updateTenant(selectedTenant.id, {
        rentStatus: "paid",
        paymentMethod,
        lastPaymentAt: new Date()
      });
      setUpdatingPayment(false);
      closeDetails();
      alert("✅ Payment recorded");
    } catch (err) {
      console.error(err);
      setUpdatingPayment(false);
      alert("❌ Failed to update payment");
    }
  };

  const bulkMarkPaid = async () => {
    if (selectedTenants.length === 0) return;
    try {
      setUpdatingBulk(true);
      for (const tenantId of selectedTenants) {
        await updateTenant(tenantId, {
          rentStatus: "paid",
          paymentMethod: bulkPaymentMethod,
          lastPaymentAt: new Date()
        });
      }
      setUpdatingBulk(false);
      setSelectedTenants([]);
      alert(`✅ Payments recorded for ${selectedTenants.length} tenants`);
    } catch (err) {
      console.error(err);
      setUpdatingBulk(false);
      alert("❌ Failed to update bulk payments");
    }
  };

  const handleTenantSelect = (tenantId) => {
    setSelectedTenants(prev =>
      prev.includes(tenantId)
        ? prev.filter(id => id !== tenantId)
        : [...prev, tenantId]
    );
  };

  // Update selectedTenant when tenants list changes to keep data fresh
  useEffect(() => {
    if (selectedTenant && isDetailsOpen) {
      const updated = tenants.find(t => t.id === selectedTenant.id);
      if (updated) {
        setSelectedTenant(updated);
      }
    }
  }, [tenants, isDetailsOpen, selectedTenant]);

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

        <div className="summary-card rent-summary">
          <h4>Monthly Rent Summary</h4>
          <div className="rent-values">
            <div className="rent-item">
              <div className="rent-label">Expected</div>
              <div className="rent-value">{currency.format(totalExpectedRent)}</div>
            </div>

            <div className="rent-item">
              <div className="rent-label">Collected</div>
              <div className="rent-value collected">{currency.format(collectedRent)}</div>
            </div>

            <div className="rent-item">
              <div className="rent-label">Due Amount</div>
              <div className="rent-value pending">{currency.format(pendingRent)}</div>
            </div>
          </div>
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

        {/* Bulk Mark Paid Section */}
        {selectedTenants.length > 0 && (
          <div style={{
            background: "#f0f9ff",
            padding: "15px",
            borderRadius: "10px",
            marginBottom: "20px",
            border: "1px solid #0ea5e9"
          }}>
            <h4 style={{ margin: "0 0 10px 0" }}>Bulk Mark Paid ({selectedTenants.length} selected)</h4>
            <label style={{ display: "block", marginBottom: "8px" }}>Payment Method:</label>
            <select
              value={bulkPaymentMethod}
              onChange={(e) => setBulkPaymentMethod(e.target.value)}
              style={{ marginRight: "10px", padding: "5px" }}
            >
              <option value="cash">Cash</option>
              <option value="online">Online</option>
              <option value="cheque">Cheque</option>
            </select>
            <button
              onClick={bulkMarkPaid}
              disabled={updatingBulk}
              style={{
                padding: "8px 16px",
                background: "#059669",
                color: "#fff",
                border: "none",
                borderRadius: "5px",
                cursor: "pointer"
              }}
            >
              {updatingBulk ? "Updating..." : "✅ Mark Paid"}
            </button>
          </div>
        )}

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
                <div className="tenant-actions">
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

                  <button
                    className="details-btn"
                    onClick={() => openDetails(t)}
                  >
                    ℹ️ Details
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tenant Details Modal */}
      {isDetailsOpen && selectedTenant && (
        <div className="modal-overlay" onClick={closeDetails}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ position: "relative" }}>
              <button
                className="modal-close"
                onClick={closeDetails}
                style={{
                  position: "absolute",
                  top: "10px",
                  right: "10px",
                  background: "none",
                  border: "none",
                  fontSize: "24px",
                  cursor: "pointer",
                  color: "#666"
                }}
              >
                ×
              </button>
              <h3>Tenant Details</h3>
            </div>

            <div className="modal-body">
              <div><strong>Name:</strong> {selectedTenant.name}</div>
              <div><strong>Phone:</strong> {selectedTenant.phone}</div>
              <div><strong>Room · Bed:</strong> Room {selectedTenant.room} · Bed {selectedTenant.bed}</div>
              <div><strong>Rent:</strong> {currency.format(Number(selectedTenant.rent) || 0)}</div>
              <div><strong>Due Date:</strong> {selectedTenant.dueDate ? selectedTenant.dueDate.toDate().toDateString() : 'N/A'}</div>
              <div><strong>Status:</strong> {selectedTenant.rentStatus}</div>

              <hr />

              <div className="payment-form">
                <label>Payment Method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  <option value="cash">Cash</option>
                  <option value="online">Online</option>
                  <option value="cheque">Cheque</option>
                </select>

                <div style={{ marginTop: 12 }}>
                  <button
                    className="reminder-btn"
                    onClick={savePaymentUpdate}
                    disabled={updatingPayment}
                  >
                    ✅ Mark Paid
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Dashboard;