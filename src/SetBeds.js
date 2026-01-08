import { useState } from "react";
import { db, auth } from "./firebase";
import { doc, setDoc } from "firebase/firestore";

function SetBeds() {
  const [beds, setBeds] = useState("");
  const [rooms, setRooms] = useState("");
  const [bedsPerRoom, setBedsPerRoom] = useState("");

  async function saveBeds(e) {
    e.preventDefault();

    const user = auth.currentUser;
    if (!user) return alert("Login again");
    // total beds and total rooms are mandatory
    if (!beds || !rooms) {
      return alert("Please enter both Total Beds and Total Rooms");
    }

    const payload = {
      ownerId: user.uid,
      totalBeds: Number(beds),
      totalRooms: Number(rooms),
      bedsPerRoom: Math.ceil(Number(beds) / Number(rooms))
    };

    await setDoc(doc(db, "pgConfig", user.uid), payload, { merge: true });

    alert("Configuration saved");
    setBeds("");
    setRooms("");
    setBedsPerRoom("");
  }

  return (
    <form onSubmit={saveBeds}>
      <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "#333" }}>Total Beds</label>
      <input
        type="number"
        placeholder="Enter Total Beds"
        value={beds}
        onChange={(e) => setBeds(e.target.value)}
        required
      />

      <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "#333", marginTop: "12px" }}>Total Rooms</label>
      <input
        type="number"
        placeholder="Enter Total Rooms"
        value={rooms}
        onChange={(e) => setRooms(e.target.value)}
        required
      />

      <button style={{ marginTop: "16px" }}>Save Configuration</button>
    </form>
  );
}

export default SetBeds;
