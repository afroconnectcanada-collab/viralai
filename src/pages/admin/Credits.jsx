import { useState } from "react";
import { Button, Card, ErrorState, Field, inputCls, useToast } from "@/components/ui";
import { callFn, newKey } from "@/lib/api";

export default function Credits() {
  const toast = useToast();
  const [username, setUsername] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState(newKey());

  async function lookup(e) {
    e?.preventDefault(); setError("");
    try { setData(await callFn("adminCredits", { action: "lookup", username })); }
    catch (err) { setError(err.message); setData(null); }
  }
  async function adjust(e) {
    e.preventDefault(); setBusy(true);
    try {
      await callFn("adminCredits", { action: "adjust", user_id: data.profile.user_id, amount: Number(amount), reason, request_id: requestId });
      toast({ tone: "success", message: "Credits adjusted and logged." });
      setAmount(""); setReason(""); setRequestId(newKey()); lookup();
    } catch (err) { toast({ tone: "error", message: err.message }); }
    finally { setBusy(false); }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <div className="space-y-4">
        <Card>
          <form onSubmit={lookup} className="flex gap-2">
            <input className={inputCls} placeholder="username" value={username} onChange={(e) => setUsername(e.target.value)} aria-label="Username" />
            <Button type="submit">Find</Button>
          </form>
          {error && <div className="mt-3"><ErrorState message={error} /></div>}
        </Card>
        {data && (
          <Card>
            <p className="font-semibold">@{data.profile.username}</p>
            <p className="font-display text-h2">{data.balance} credits</p>
            <form onSubmit={adjust} className="mt-4 space-y-3">
              <Field label="Amount (+ add, − remove)" id="amt"><input id="amt" type="number" step={1} className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} required /></Field>
              <Field label="Reason (required, shown to the user)" id="rsn"><input id="rsn" className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} required /></Field>
              <Button type="submit" loading={busy} disabled={!amount || !reason}>Apply adjustment</Button>
            </form>
          </Card>
        )}
      </div>
      {data && (
        <Card>
          <h2 className="text-h3">Ledger (latest 100)</h2>
          <p className="text-sm text-muted">Entries are never edited or deleted. Corrections are new entries.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-caption text-muted"><tr>{["When", "Type", "Amount", "Balance after", "Reason", "By"].map((h) => <th key={h} className="px-2 py-1.5">{h}</th>)}</tr></thead>
              <tbody>{data.entries.map((e) => (
                <tr key={e.id} className="border-t border-line">
                  <td className="whitespace-nowrap px-2 py-1.5">{new Date(e.created_date).toLocaleString()}</td>
                  <td className="px-2 py-1.5">{e.type}</td><td className="px-2 py-1.5">{e.amount}</td><td className="px-2 py-1.5">{e.balance_after}</td>
                  <td className="px-2 py-1.5">{e.reason}</td><td className="px-2 py-1.5 text-caption">{e.actor}</td>
                </tr>))}</tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
