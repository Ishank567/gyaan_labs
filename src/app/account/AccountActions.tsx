"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase/client";
import { useProgress } from "@/lib/progress/provider";

export function AccountActions() {
  const router = useRouter();
  const { resetDevice, toast } = useProgress();
  const [confirm, setConfirm] = useState(false);
  const sb = browserClient();

  const signOut = async () => {
    await sb?.auth.signOut();
    router.push("/");
    router.refresh();
  };
  const deleteData = async () => {
    const { data } = (await sb?.auth.getUser()) ?? { data: { user: null } };
    if (sb && data.user) {
      await sb.from("mock_attempts").delete().eq("user_id", data.user.id);
      await sb.from("user_progress").delete().eq("user_id", data.user.id);
    }
    resetDevice();
    setConfirm(false);
    toast("Your progress was deleted");
  };

  return (
    <div className="form">
      <div className="row">
        <button type="button" className="btn" onClick={signOut}>Sign out</button>
      </div>
      <div className="card" style={{ borderColor: "var(--bad)" }}>
        <h2 className="h3">Delete my progress</h2>
        <p className="muted">Removes your streak, ticked topics, saved questions and mock history from this device and your account. This cannot be undone.</p>
        {confirm ? (
          <div className="row">
            <button type="button" className="btn" style={{ borderColor: "var(--bad)", color: "var(--bad)" }} onClick={deleteData}>Yes, delete everything</button>
            <button type="button" className="btn" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        ) : (
          <button type="button" className="btn" onClick={() => setConfirm(true)}>Delete my progress</button>
        )}
      </div>
    </div>
  );
}
