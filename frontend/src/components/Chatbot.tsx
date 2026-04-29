import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChatMessage, Product } from '../types';
import { sendChatMessage, makeBotMessage, makeUserMessage } from '../services/chatbot';
import './Chatbot.css';

const WELCOME: ChatMessage = makeBotMessage(
  "Hi! 👋 I'm ShopBot, your ShopMate assistant. I can help you find products, track orders, or answer any questions. What can I help you with today?"
);

function ProductMini({ product }: { product: Product }) {
  return (
    <Link to={`/products/${product.id}`} className="chatbot__product">
      <img src={product.image} alt={product.name} className="chatbot__product-img" />
      <div className="chatbot__product-info">
        <span className="chatbot__product-name">{product.name}</span>
        <span className="chatbot__product-price">${product.price.toFixed(2)}</span>
      </div>
      <span className="chatbot__product-arrow">→</span>
    </Link>
  );
}

function Message({ msg }: { msg: ChatMessage }) {
  const isBot = msg.role === 'bot';
  return (
    <div className={`chatbot__msg ${isBot ? 'chatbot__msg--bot' : 'chatbot__msg--user'}`}>
      {isBot && <div className="chatbot__avatar">✦</div>}
      <div className="chatbot__bubble">
        <p className="chatbot__text" dangerouslySetInnerHTML={{
          __html: msg.content
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br/>')
        }} />
        {msg.products && msg.products.length > 0 && (
          <div className="chatbot__products">
            {msg.products.map((p) => <ProductMini key={p.id} product={p} />)}
          </div>
        )}
        <span className="chatbot__time">
          {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}

const QUICK_REPLIES = ['Show me deals', 'Track my order', 'Return policy', 'Best sellers'];

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [unread, setUnread] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (open) { setUnread(0); inputRef.current?.focus(); }
  }, [open]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg = makeUserMessage(trimmed);
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const reply = await sendChatMessage(trimmed);
      const botMsg = makeBotMessage(reply.content, reply.products);
      setMessages((prev) => [...prev, botMsg]);
      if (!open) setUnread((u) => u + 1);
    } catch {
      setMessages((prev) => [...prev, makeBotMessage("Sorry, I'm having trouble connecting. Please try again!")]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); send(input); };

  return (
    <>
      {/* FAB */}
      <button
        className={`chatbot__fab ${open ? 'chatbot__fab--open' : ''}`}
        onClick={() => setOpen(!open)}
        aria-label="Open chat"
      >
        {open ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
          </svg>
        )}
        {unread > 0 && !open && <span className="chatbot__fab-badge">{unread}</span>}
      </button>

      {/* Panel */}
      {open && (
        <div className="chatbot__panel">
          {/* Header */}
          <div className="chatbot__header">
            <div className="chatbot__header-info">
              <div className="chatbot__header-avatar">✦</div>
              <div>
                <span className="chatbot__header-name">ShopBot</span>
                <span className="chatbot__header-status">● Online</span>
              </div>
            </div>
            <button className="chatbot__header-close" onClick={() => setOpen(false)}>✕</button>
          </div>

          {/* Messages */}
          <div className="chatbot__messages">
            {messages.map((m) => <Message key={m.id} msg={m} />)}
            {loading && (
              <div className="chatbot__msg chatbot__msg--bot">
                <div className="chatbot__avatar">✦</div>
                <div className="chatbot__bubble chatbot__typing">
                  <span /><span /><span />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick replies */}
          <div className="chatbot__quick">
            {QUICK_REPLIES.map((r) => (
              <button key={r} className="chatbot__quick-btn" onClick={() => send(r)}>{r}</button>
            ))}
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="chatbot__input-row">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me anything…"
              className="chatbot__input"
              disabled={loading}
            />
            <button
              type="submit"
              className="chatbot__send"
              disabled={!input.trim() || loading}
              aria-label="Send"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </form>
        </div>
      )}
    </>
  );
}
