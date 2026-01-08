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

import "./Dashboard.css";

function Dashboard() {
  const [tenants, setTenants] = useState([]);
  const [totalBeds, setTotalBeds] = useState(0);
  const [totalRooms, setTotalRooms] = useState(0);
  const [bedsPerRoom, setBedsPerRoom] = useState(3);
  const [editing, setEditing] = useState(false);
  const [tempTotalRooms, setTempTotalRooms] = useState(0);
  const [tempBedsPerRoom, setTempBedsPerRoom] = useState(3);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("cash");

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
      setTenants(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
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

  const today = new Date();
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

                <div className="tenant-actions">
                  <button onClick={() => sendReminder(t)}>Send Reminder</button>
                  <button onClick={() => showDetails(t)}>Details</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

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
    </div>
  );
}

export default Dashboard;
