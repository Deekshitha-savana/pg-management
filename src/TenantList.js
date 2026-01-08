import { useEffect, useState } from "react";
import { db } from "./firebase";
import { collection, onSnapshot } from "firebase/firestore";

function TenantList() {
  const [tenants, setTenants] = useState([]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "tenants"), (snapshot) => {
      setTenants(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => unsub();
  }, []);

  return (
    <div>
      <h3>Tenants</h3>

      {tenants.map(t => (
        <div key={t.id} style={{ borderBottom: "1px solid #ccc", padding: "8px" }}>
          <strong>{t.name}</strong> – Room {t.room}, Bed {t.bed}  
          <br />
          Rent: ₹{t.rent} ({t.rentStatus})
          <br />
          Floor: {t.floor || 'N/A'}
          <br />
          Aadhaar: {t.aadhaar ? ('****' + String(t.aadhaar).slice(-4)) : 'N/A'}
          <br />
          Emergency: {t.emergencyContact || 'N/A'}
        </div>
      ))}
    </div>
  );
}

export default TenantList;
