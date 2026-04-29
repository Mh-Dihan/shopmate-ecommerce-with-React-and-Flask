import { ChatMessage, Product } from '../types';
import { chatbotAPI } from './api';
import { MOCK_PRODUCTS } from '../hooks/useProducts';

// ── Chatbot session manager ───────────────────────────────────

let SESSION_ID = `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export function getSessionId(): string {
  return SESSION_ID;
}

export function resetSession(): void {
  SESSION_ID = `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// ── Local fallback NLP intent matching ───────────────────────

interface LocalReply {
  content: string;
  products?: Product[];
}

const GREETINGS = ['hi', 'hello', 'hey', 'good morning', 'good evening', 'howdy'];
const FAREWELLS = ['bye', 'goodbye', 'see you', 'take care', 'cya'];
const HELP_KEYWORDS = ['help', 'support', 'assist', 'how do i', 'can you'];
const ORDER_KEYWORDS = ['order', 'track', 'shipping', 'delivery', 'when will'];
const RETURN_KEYWORDS = ['return', 'refund', 'exchange', 'money back'];
const PRICE_KEYWORDS = ['price', 'cost', 'cheap', 'expensive', 'affordable', 'discount', 'sale', 'offer'];
const SEARCH_KEYWORDS = ['show me', 'find', 'search', 'looking for', 'want', 'need', 'recommend'];

function matchKeywords(input: string, keywords: string[]): boolean {
  // Use word boundaries (\b) to ensure we match whole words and ignore casing properly
  return keywords.some((k) => new RegExp(`\\b${k}\\b`, 'i').test(input));
}

function searchProducts(query: string): Product[] {
  if (!query || query.length < 2) return [];
  const q = query.toLowerCase();
  return MOCK_PRODUCTS.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.tags.some((t) => t.includes(q))
  ).slice(0, 3);
}

export function localFallback(userInput: string): LocalReply {
  const input = userInput.toLowerCase().trim();

  if (matchKeywords(input, GREETINGS)) {
    return {
      content:
        "Hello! 👋 Welcome to ShopMate! I'm here to help you find amazing products, track orders, and answer any questions. What can I do for you today?",
    };
  }

  if (matchKeywords(input, FAREWELLS)) {
    return {
      content: "Thanks for visiting ShopMate! 🌟 Have a wonderful day and happy shopping!",
    };
  }

  if (matchKeywords(input, ORDER_KEYWORDS)) {
    return {
      content:
        "📦 To track your order, head to **My Orders** in your account dashboard. Orders typically ship within 1–2 business days, with delivery in 3–7 days. Need help with a specific order?",
    };
  }

  if (matchKeywords(input, RETURN_KEYWORDS)) {
    return {
      content:
        "🔄 We offer a **30-day hassle-free return policy** on all items. Simply go to My Orders, select the item, and click 'Return'. Refunds are processed within 5–7 business days.",
    };
  }

  if (matchKeywords(input, PRICE_KEYWORDS)) {
    const saleItems = MOCK_PRODUCTS.filter((p) => p.badge === 'Sale' || p.originalPrice);
    return {
      content:
        "💰 Great news! We have some fantastic deals right now. Here are our current sale items:",
      products: saleItems.slice(0, 3),
    };
  }

  if (matchKeywords(input, HELP_KEYWORDS)) {
    return {
      content:
        "I can help you with:\n• 🔍 **Find products** — just tell me what you're looking for\n• 📦 **Track orders** — ask about your order status\n• 🔄 **Returns & refunds** — learn our return policy\n• 💰 **Deals & offers** — discover current sales\n• 📞 **Contact support** — connect with our team\n\nWhat would you like help with?",
    };
  }

  if (matchKeywords(input, SEARCH_KEYWORDS)) {
    // Dynamically build the regex from the SEARCH_KEYWORDS array to extract the query
    const pattern = new RegExp(SEARCH_KEYWORDS.join('|'), 'gi');
    const query = input.replace(pattern, '').trim();
    const found = searchProducts(query);
    if (found.length > 0) {
      return {
        content: `✨ Here are some products matching **"${query}"**:`,
        products: found,
      };
    }
  }

  // Generic product search
  const found = searchProducts(input);
  if (found.length > 0) {
    return {
      content: `I found some products that might interest you:`,
      products: found,
    };
  }

  return {
    content:
      "I'm not sure I understand that. 🤔 Could you rephrase? You can ask me about products, orders, returns, or type **'help'** to see everything I can do!",
  };
}

// ── Main send function ────────────────────────────────────────

export async function sendChatMessage(
  userInput: string
): Promise<{ content: string; products?: Product[] }> {
  try {
    const res = await chatbotAPI.sendMessage(userInput, SESSION_ID);
    return { content: res.reply, products: res.products };
  } catch {
    // Backend unavailable — use local NLP fallback
    return localFallback(userInput);
  }
}

export function makeBotMessage(
  content: string,
  products?: Product[]
): ChatMessage {
  return {
    id: `bot_${Date.now()}`,
    role: 'bot',
    content,
    timestamp: new Date(),
    products,
  };
}

export function makeUserMessage(content: string): ChatMessage {
  return {
    id: `usr_${Date.now()}`,
    role: 'user',
    content,
    timestamp: new Date(),
  };
}
