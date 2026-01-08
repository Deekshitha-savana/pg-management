import { useState } from "react";
import { db, auth } from "./firebase";
import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  Timestamp
} from "firebase/firestore";

function AddTenant() {
  const [tenant, setTenant] = useState({
    name: "",
    phone: "",
    room: "",
    bed: "",
    rent: ""
  });

  // 🔹 Handle input change
  function handleChange(e) {
    setTenant({
      ...tenant,
      [e.target.name]: e.target.value
    });
  }

  // 🔹 Submit tenant with duplicate check
  async function handleSubmit(e) {
    e.preventDefault();

    try {
      const user = auth.currentUser;
      if (!user) {
        alert("Please login again");
        return;
      }

      // ✅ Format phone number (always +91)
      const formattedPhone = tenant.phone.startsWith("+91")
        ? tenant.phone
        : `+91${tenant.phone}`;

      // 🔍 Check duplicate tenant (same owner + same phone)
      const q = query(
        collection(db, "tenants"),
        where("ownerId", "==", user.uid),
        where("phone", "==", formattedPhone)
      );

      const snapshot = await getDocs(q);

      if (!snapshot.empty) {
        alert("❌ Tenant with this phone number already exists!");
        return;
      }

      // 📅 Rent due date → 5th of next month
      const today = new Date();
      const dueDate = new Date(
        today.getFullYear(),
        today.getMonth() + 1,
        5
      );

      // ✅ Add tenant
      await addDoc(collection(db, "tenants"), {
        name: tenant.name,
        phone: formattedPhone,
        room: tenant.room,
        bed: tenant.bed,
        rent: tenant.rent,
        ownerId: user.uid,
        rentStatus: "unpaid",
        dueDate: Timestamp.fromDate(dueDate),
        createdAt: Timestamp.now()
      });

      // 🔄 CLEAR STATE IMMEDIATELY - before alert
      setTenant({
        name: "",
        phone: "",
        room: "",
        bed: "",
        rent: ""
      });

      // Show alert AFTER clearing
      alert("✅ Tenant added successfully!");
    } catch (error) {
      console.error(error);
      alert("❌ Failed to add tenant");
    }
  }

  return (
    <div style={{ marginTop: "30px" }}>
      <h3>Add Tenant</h3>

      <form onSubmit={handleSubmit}>
        <input
          name="name"
          placeholder="Tenant Name"
          value={tenant.name}
          onChange={handleChange}
          required
        />

        <input
          name="phone"
          placeholder="Phone Number (10 digits)"
          value={tenant.phone}
          onChange={handleChange}
          required
        />

        <input
          name="room"
          placeholder="Room Number"
          value={tenant.room}
          onChange={handleChange}
          required
        />

        <input
          name="bed"
          placeholder="Bed Number"
          value={tenant.bed}
          onChange={handleChange}
          required
        />

        <input
          name="rent"
          placeholder="Monthly Rent"
          value={tenant.rent}
          onChange={handleChange}
          required
        />

        <button type="submit">Add Tenant</button>
      </form>
    </div>
  );
}

export default AddTenant;
