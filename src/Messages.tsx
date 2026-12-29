import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, RefreshCw, Send, Users } from "lucide-react";

type Member = { id: string; display_name: string };
type Conversation = { user_id: string; display_name: string; last_message: string; created_at: string; unread_count?: number };
type Message = { id: string; sender_id: string; receiver_id: string; message: string; created_at: string; sender_name: string };

function Messages({ userId, onRead }: { userId: string; onRead?: () => void }) {
  const [members, setMembers] = useState<Member[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [threadLoading, setThreadLoading] = useState(false);
  const [error, setError] = useState("");
  const threadRequest = useRef(0);
  const listRequest = useRef(0);
  const selectedRef = useRef(selected);
  const sendingLock = useRef(false);

  const load = useCallback(async () => {
    const requestId = ++listRequest.current;
    setLoading(true);
    setError("");
    try {
      const [memberResponse, conversationResponse] = await Promise.all([
        fetch("/api/members", { credentials: "same-origin", cache: "no-store" }),
        fetch("/api/messages", { credentials: "same-origin", cache: "no-store" })
      ]);
      const memberData = await memberResponse.json();
      const conversationData = await conversationResponse.json();
      if (!memberResponse.ok) throw new Error(memberData.error || "Nu am putut încărca membrii.");
      if (!conversationResponse.ok) throw new Error(conversationData.error || "Nu am putut încărca conversațiile.");
      if (requestId !== listRequest.current) return;
      setMembers(memberData.members || []);
      setConversations(conversationData.conversations || []);
    } catch (e) {
      if (requestId === listRequest.current) setError(e instanceof Error ? e.message : "Eroare la încărcare.");
    } finally {
      if (requestId === listRequest.current) setLoading(false);
    }
  }, []);

  const loadThread = useCallback(async (otherId: string) => {
    const requestId = ++threadRequest.current;
    if (!otherId) { setMessages([]); setThreadLoading(false); return; }
    setThreadLoading(true);
    setMessages([]);
    setError("");
    try {
      const response = await fetch(`/api/messages?with=${encodeURIComponent(otherId)}`, { credentials: "same-origin", cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Nu am putut încărca conversația.");
      if (requestId !== threadRequest.current) return;
      setMessages(data.messages || []);
      // The API requires JSON content type even though this update has no payload.
      void fetch(`/api/messages?with=${encodeURIComponent(otherId)}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({})
      }).then(response => {
        if (response.ok && selectedRef.current === otherId) onRead?.();
      }).catch(() => {});
    } catch (e) {
      if (requestId === threadRequest.current) setError(e instanceof Error ? e.message : "Eroare la încărcarea conversației.");
    } finally {
      if (requestId === threadRequest.current) setThreadLoading(false);
    }
  }, [onRead]);

  useEffect(() => {
    void load();
    return () => { listRequest.current += 1; };
  }, [load]);
  useEffect(() => {
    selectedRef.current = selected;
    void loadThread(selected);
    return () => { threadRequest.current += 1; };
  }, [selected, loadThread]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const receiverId = selected;
    const message = draft.trim();
    if (!receiverId || !message || sendingLock.current) return;
    sendingLock.current = true;
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/messages", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiver_id: receiverId, message })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Mesajul nu a putut fi trimis.");
      if (selectedRef.current === receiverId) {
        setDraft("");
        await loadThread(receiverId);
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Eroare la trimitere.");
    } finally {
      sendingLock.current = false;
      setSending(false);
    }
  }

  const selectedMember = members.find(member => member.id === selected);
  const selectedConversation = conversations.find(item => item.user_id === selected);
  const selectedName = selectedMember?.display_name || selectedConversation?.display_name || "Membru";

  return <section className="messages-module">
    <div className="messages-toolbar">
      <div><h2>Conversațiile tale</h2><p>Mesaje private între membrii COM-Unity.</p></div>
      <button className="requests-refresh" onClick={() => { void load(); if (selected) void loadThread(selected); }} disabled={loading} aria-label="Reîncarcă"><RefreshCw size={17}/></button>
    </div>
    {error && <div className="requests-alert error" role="alert">{error}</div>}
    <div className="messages-layout">
      <aside className="dashboard-panel messages-people">
        <h3><Users size={17}/> Membri</h3>
        {loading ? <p>Se încarcă...</p> : members.length === 0 ? <p>Nu există alți membri confirmați.</p> : members.map(member =>
          <button key={member.id} className={selected === member.id ? "message-person selected" : "message-person"} onClick={() => { selectedRef.current = member.id; setSelected(member.id); }}>
            <span className="message-avatar">{member.display_name.trim().charAt(0).toUpperCase() || "M"}</span><span>{member.display_name}</span>
            {conversations.find(item => item.user_id === member.id)?.unread_count ? <span className="message-unread-badge">{conversations.find(item => item.user_id === member.id)?.unread_count}</span> : null}
          </button>
        )}
      </aside>
      <div className="dashboard-panel messages-thread">
        {selected ? <>
          <div className="messages-thread-heading"><span className="message-avatar">{selectedName.trim().charAt(0).toUpperCase() || "M"}</span><div><strong>{selectedName}</strong><small>Conversație privată</small></div></div>
          <div className="messages-list">
            {threadLoading ? <div className="messages-empty" role="status" aria-live="polite"><span className="messages-loading-indicator" aria-hidden="true"/><p>Se încarcă conversația…</p></div> : messages.length === 0 ? <div className="messages-empty"><MessageCircle size={25}/><p>Nu există mesaje. Trimite primul mesaj!</p></div> : messages.map(item =>
              <div key={item.id} className={item.sender_id === userId ? "message-bubble own" : "message-bubble"}>
                <p>{item.message}</p><time>{new Date(item.created_at).toLocaleString("ro-RO")}</time>
              </div>
            )}
          </div>
          <form className="message-compose" onSubmit={sendMessage}>
            <textarea value={draft} onChange={event => setDraft(event.target.value)} maxLength={5000} rows={2} placeholder="Scrie un mesaj..." required />
            <button className="button button-primary" disabled={sending || !draft.trim()}><Send size={16}/>{sending ? "Se trimite..." : "Trimite"}</button>
          </form>
        </> : <div className="messages-empty"><MessageCircle size={30}/><strong>Alege un membru</strong><p>Selectează un membru din listă pentru a începe o conversație.</p></div>}
      </div>
    </div>
  </section>;
}

export default Messages;
