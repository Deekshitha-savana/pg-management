import { collection, addDoc, onSnapshot, doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";

const tenantCollection = collection(db, "tenants");

// Add tenant (REAL database write)
export const addTenant = async (tenant) => {
  await addDoc(tenantCollection, {
    ...tenant,
    createdAt: new Date(),
    rentStatus: "unpaid"
  });
};

// Listen to tenants (REAL-TIME updates)
export const listenToTenants = (callback) => {
  return onSnapshot(tenantCollection, (snapshot) => {
    const tenants = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    callback(tenants);
  });
};

// Update tenant fields (e.g., rentStatus, paymentMethod)
export const updateTenant = async (id, data) => {
  const ref = doc(db, "tenants", id);
  await updateDoc(ref, data);
};
