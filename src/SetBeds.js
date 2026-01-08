import { useState } from "react";
import { db, auth } from "./firebase";
import { doc, setDoc } from "firebase/firestore";

function SetBeds() {
  const [beds, setBeds] = useState("");

  async function saveBeds(e) {
    e.preventDefault();

    const user = auth.currentUser;
    if (!user) return alert("Login again");

    await setDoc(doc(db, "pgConfig", user.uid), {
      ownerId: user.uid,
      totalBeds: Number(beds)
    });

    alert("Total beds saved");
    setBeds("");
  }

  return (
    <form onSubmit={saveBeds}>
      <input
        type="number"
        placeholder="Enter Total Beds"
        value={beds}
        onChange={(e) => setBeds(e.target.value)}
        required
      />
      <button>Save Beds</button>
    </form>
  );
}

export default SetBeds;
