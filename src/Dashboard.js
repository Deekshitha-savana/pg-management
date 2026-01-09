import { useEffect, useState } from "react";
import { db, auth } from "./firebase";
import {
  collection,
  onSnapshot,
  query,
  where,
  doc,
  onSnapshot as onDocSnapshot,
  setDoc,
  updateDoc,
  Timestamp,
} from "firebase/firestore";

import { updateTenant } from "./services/tenantService";

import "./Dashboard.css";

function Dashboard() {
  const [tenants, setTenants] = useState([]);
  const [totalBeds, setTotalBeds] = useState(0);
<<<<<<< HEAD
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [updatingPayment, setUpdatingPayment] = useState(false);
  const [selectedTenants, setSelectedTenants] = useState([]);
  const [bulkPaymentMethod, setBulkPaymentMethod] = useState("cash");
  const [updatingBulk, setUpdatingBulk] = useState(false);
=======
  const [totalRooms, setTotalRooms] = useState(0);
  const [bedsPerRoom, setBedsPerRoom] = useState(3);
  const [editing, setEditing] = useState(false);
  const [tempTotalRooms, setTempTotalRooms] = useState(0);
  const [tempBedsPerRoom, setTempBedsPerRoom] = useState(3);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("cash");
>>>>>>> 9e461efd7de66e9f32c8232462b4a33017bb9081

  /* ================================
     FIRESTORE DATA
  ================================= */
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const tenantQuery = query(
      collection(db, "tenants"),
      where("ownerId", "==", user.uid)
    );

    const unsubTenants = onSnapshot(tenantQuery, (snapshot) => {
<<<<<<< HEAD
      const list = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data()
      }));

      // dedupe by id to avoid duplicate tenant entries
      const unique = Array.from(new Map(list.map((t) => [t.id, t])).values());
      setTenants(unique);
=======
      setTenants(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
>>>>>>> 9e461efd7de66e9f32c8232462b4a33017bb9081
    });

    const configRef = doc(db, "pgConfig", user.uid);
    const unsubConfig = onDocSnapshot(configRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setTotalBeds(data.totalBeds || 0);
        setTotalRooms(data.totalRooms || 0);
        setBedsPerRoom(data.bedsPerRoom || 3);
        setTempTotalRooms(data.totalRooms || 0);
        setTempBedsPerRoom(data.bedsPerRoom || 3);
      }
    });

    return () => {
      unsubTenants();
      unsubConfig();
    };
  }, []);

  async function updateConfig() {
    const user = auth.currentUser;
    if (!user) return;

    await setDoc(
      doc(db, "pgConfig", user.uid),
      {
        ownerId: user.uid,
        totalBeds: totalBeds, // keep existing
        totalRooms: tempTotalRooms,
        bedsPerRoom: tempBedsPerRoom,
      },
      { merge: true }
    );

    setEditing(false);
  }

  function sendReminder(tenant) {
    // Placeholder for send reminder functionality
    alert(`Reminder sent to ${tenant.name}`);
  }

  function showDetails(tenant) {
    setSelectedTenant(tenant);
    setPaymentMethod(tenant.paymentMethod || "cash");
  }

  async function markAsPaid() {
    if (!selectedTenant) return;

    await updateDoc(doc(db, "tenants", selectedTenant.id), {
      rentStatus: "paid",
      paymentMethod: paymentMethod,
      paymentDate: Timestamp.now(),
    });

    setSelectedTenant(null);
  }

  /* ================================
     ROOM & BED LOGIC (CORE FIX)
  ================================= */
  const roomMap = {};

  tenants.forEach((t) => {
    if (!roomMap[t.room]) {
      roomMap[t.room] = [];
    }
    roomMap[t.room].push(Number(t.bed));
  });

  const occupiedRooms = Object.keys(roomMap).length;
  const vacantRooms = totalRooms - occupiedRooms;

  const occupiedBeds = tenants.length;
  const vacantBeds = totalBeds - occupiedBeds;

<<<<<<< HEAD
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

=======
  const today = new Date();
>>>>>>> 9e461efd7de66e9f32c8232462b4a33017bb9081
  const overdueCount = tenants.filter((t) => {
    const due = t.dueDate?.toDate();
    return due && today > due && t.rentStatus === "unpaid";
  }).length;

  // Monthly summary
  const expectedAmount = tenants.reduce(
    (sum, t) => sum + Number(t.rent || 0),
    0
  );
  const collectedAmount = tenants
    .filter((t) => t.rentStatus === "paid")
    .reduce((sum, t) => sum + Number(t.rent || 0), 0);
  const dueAmount = tenants
    .filter((t) => t.rentStatus === "unpaid")
    .reduce((sum, t) => sum + Number(t.rent || 0), 0);

  /* ================================
     UI
  ================================= */
  return (
    <div className="dashboard-container">
      <h3 className="dashboard-title">PG Overview</h3>

      {/* SUMMARY */}
      <div className="card-row">
        <div className="summary-card total">
          <h4>Total Rooms</h4>
          <p>{totalRooms}</p>
        </div>

        <div className="summary-card occupied">
          <h4>Occupied Rooms</h4>
          <p>{occupiedRooms}</p>
        </div>

        <div className="summary-card vacant">
          <h4>Vacant Rooms</h4>
          <p>{vacantRooms}</p>
        </div>

        <div className="summary-card total">
          <h4>Total Beds</h4>
          <p>{totalBeds}</p>
        </div>

        <div className="summary-card occupied">
          <h4>Occupied Beds</h4>
          <p>{occupiedBeds}</p>
        </div>

        <div className="summary-card vacant">
          <h4>Vacant Beds</h4>
          <p>{vacantBeds}</p>
        </div>

<<<<<<< HEAD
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
=======
        <div className="summary-card total">
          <h4>Beds per Room</h4>
          <p>{bedsPerRoom}</p>
        </div>

        <div className="summary-card total">
          <h4>Expected Amount</h4>
          <p>₹{expectedAmount}</p>
        </div>

        <div className="summary-card occupied">
          <h4>Collected Amount</h4>
          <p>₹{collectedAmount}</p>
        </div>

        <div className="summary-card vacant">
          <h4>Due Amount</h4>
          <p>₹{dueAmount}</p>
        </div>

        <div className="summary-card overdue">
          <h4>Overdue</h4>
          <p>{overdueCount}</p>
>>>>>>> 9e461efd7de66e9f32c8232462b4a33017bb9081
        </div>
      </div>

      {/* CONFIGURATION */}
      <div className="config-section">
        <h3>PG Configuration</h3>
        {!editing ? (
          <div>
            <p>Total Rooms: {totalRooms}</p>
            <p>Beds per Room: {bedsPerRoom}</p>
            <button onClick={() => setEditing(true)}>
              Update Configuration
            </button>
          </div>
        ) : (
          <div>
            <label>
              Total Rooms:
              <input
                type="number"
                value={tempTotalRooms}
                onChange={(e) => setTempTotalRooms(Number(e.target.value))}
              />
            </label>
            <label>
              Beds per Room:
              <input
                type="number"
                value={tempBedsPerRoom}
                onChange={(e) => setTempBedsPerRoom(Number(e.target.value))}
              />
            </label>
            <button onClick={updateConfig}>Save</button>
            <button onClick={() => setEditing(false)}>Cancel</button>
          </div>
        )}
      </div>

      {/* TENANTS */}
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
          {tenants.map((t) => {
            const due = t.dueDate?.toDate();
            const occupiedBedsInRoom = roomMap[t.room] || [];

            return (
              <div key={t.id} className="tenant-card">
                <div className="tenant-header">
                  <div className="tenant-name">{t.name}</div>
                  <span className="rent-badge">
                    {t.rentStatus.toUpperCase()}
                  </span>
                </div>

                <div className="tenant-info">
                  <div>📞 {t.phone}</div>
                  <div>
                    🛏 Room {t.room} · Bed {t.bed}
                  </div>
                  <div>💰 ₹{t.rent}</div>
                  <div>📅 {due ? due.toDateString() : "N/A"}</div>

                  {/* BED STATUS */}
                  <div style={{ marginTop: "8px" }}>
                    {Array.from({ length: bedsPerRoom }).map((_, i) => {
                      const bedNo = i + 1;
                      const isOccupied = occupiedBedsInRoom.includes(bedNo);

                      return (
                        <span
                          key={bedNo}
                          title={`Bed ${bedNo}`}
                          style={{
                            display: "inline-block",
                            width: "12px",
                            height: "12px",
                            borderRadius: "50%",
                            marginRight: "6px",
                            backgroundColor: isOccupied ? "#dc2626" : "#16a34a",
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

<<<<<<< HEAD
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
=======
                <div className="tenant-actions">
                  <button onClick={() => sendReminder(t)}>Send Reminder</button>
                  <button onClick={() => showDetails(t)}>Details</button>
>>>>>>> 9e461efd7de66e9f32c8232462b4a33017bb9081
                </div>
              </div>
            );
          })}
        </div>
      </div>

<<<<<<< HEAD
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

=======
      {/* TENANT DETAILS */}
      {selectedTenant && (
        <div className="tenant-details">
          <h3>Details for {selectedTenant.name}</h3>
          <p>Phone: {selectedTenant.phone}</p>
          <p>
            Room: {selectedTenant.room}, Bed: {selectedTenant.bed}
          </p>
          <p>Rent: ₹{selectedTenant.rent}</p>
          <p>Status: {selectedTenant.rentStatus}</p>
          <p>Due Date: {selectedTenant.dueDate?.toDate().toDateString()}</p>
          {selectedTenant.paymentMethod && (
            <p>Payment Method: {selectedTenant.paymentMethod}</p>
          )}
          {selectedTenant.paymentDate && (
            <p>
              Payment Date: {selectedTenant.paymentDate.toDate().toDateString()}
            </p>
          )}
          {selectedTenant.rentStatus === "unpaid" && (
            <div>
              <label>
                Payment Method:
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="cash">Cash</option>
                  <option value="online">Online</option>
                  <option value="card">Card</option>
                </select>
              </label>
              <button onClick={markAsPaid}>Mark as Paid</button>
            </div>
          )}
          <button onClick={() => setSelectedTenant(null)}>Close</button>
        </div>
      )}
>>>>>>> 9e461efd7de66e9f32c8232462b4a33017bb9081
    </div>
  );
}

export default Dashboard;