import re
from typing import Tuple, List, Dict
from collections import defaultdict
from models.order import Order
from models.product import Product


class ChatbotService:
    """
    Rule-based NLP chatbot with intent detection, entity extraction,
    and product search. Falls back gracefully when no DB is available.
    """

    # ── Intent definitions ─────────────────────────────────────
    INTENTS = {
        'greeting':    r'\b(hi|hello|hey|good (morning|evening|afternoon)|howdy|sup)\b',
        'farewell':    r'\b(bye|goodbye|see you|take care|cya|later)\b',
        'help':        r'\b(help|support|assist|what can you do|options)\b',
        'order_track': r'\b(track|where is|order status|my order|shipping|delivery|when will)\b',
        'availability': r'\b(available|availability|in stock|out of stock|how many|how much stock|stock)\b',
        'returns':     r'\b(return|refund|exchange|money back|cancel)\b',
        'price':       r'\b(price|cost|cheap|expensive|affordable|budget|discount|sale|deal|offer)\b',
        'product_search': r'\b(show|find|search|looking for|want|need|recommend|suggest|give me)\b',
        'best_sellers':r'\b(best seller|popular|top rated|trending|most bought|favourite)\b',
        'new_arrivals':r'\b(new|latest|recent|just arrived|fresh)\b',
        'category':    r'\b(electronics?|fashion|beauty|home|sports?|clothes?|shoes?|watch|bag|wallet)\b',
        'greeting_name': r'\b(what is your name|who are you|are you a bot|are you human)\b',
    }

    # ── Session memory ─────────────────────────────────────────
    def __init__(self):
        self._sessions: Dict[str, List[dict]] = defaultdict(list)

    # ── Main respond method ────────────────────────────────────

    def respond(self, message: str, session_id: str, user_id: int | None = None) -> Tuple[str, List]:
        """Return (reply_text, list_of_Product_objects)."""
        self._sessions[session_id].append({'role': 'user', 'text': message})

        intent   = self._detect_intent(message)
        reply, products = self._build_reply(intent, message, user_id=user_id)

        self._sessions[session_id].append({'role': 'bot', 'text': reply})
        return reply, products

    def get_history(self, session_id: str) -> list:
        return self._sessions.get(session_id, [])

    # ── Intent detection ───────────────────────────────────────

    def _detect_intent(self, text: str) -> str:
        lowered = text.lower()
        for intent, pattern in self.INTENTS.items():
            if re.search(pattern, lowered):
                return intent
        return 'unknown'

    # ── Reply builder ──────────────────────────────────────────

    def _build_reply(self, intent: str, message: str, user_id: int | None = None) -> Tuple[str, List]:
        handlers = {
            'greeting':       self._handle_greeting,
            'farewell':       self._handle_farewell,
            'help':           self._handle_help,
            'order_track':    self._handle_order_track,
            'availability':   self._handle_availability,
            'returns':        self._handle_returns,
            'price':          self._handle_price,
            'product_search': self._handle_search,
            'best_sellers':   self._handle_best_sellers,
            'new_arrivals':   self._handle_new_arrivals,
            'category':       self._handle_category,
            'greeting_name':  self._handle_name,
            'unknown':        self._handle_unknown,
        }
        handler = handlers.get(intent, self._handle_unknown)
        return handler(message, user_id=user_id) if intent in {'order_track', 'availability', 'returns'} else handler(message)

    # ── Intent handlers ────────────────────────────────────────

    def _handle_greeting(self, _):
        return (
            "Hello! 👋 Welcome to **ShopMate**! I'm ShopBot, your personal shopping assistant.\n\n"
            "I can help you:\n• 🔍 Find products\n• 💰 Discover deals\n• 📦 Track orders\n• 🔄 Handle returns\n\n"
            "What can I help you with today?",
            []
        )

    def _handle_farewell(self, _):
        return ("Thanks for visiting ShopMate! 🌟 Have a wonderful day. Come back soon!", [])

    def _handle_name(self, _):
        return ("I'm **ShopBot** 🤖 — ShopMate's AI shopping assistant, powered by machine learning to help you find exactly what you're looking for!", [])

    def _handle_help(self, _):
        return (
            "Here's what I can do for you:\n\n"
            "• 🔍 **Find products** — \"Show me watches\" or \"I need running shoes\"\n"
            "• 💰 **Deals & sales** — \"What's on sale?\" or \"Show me discounts\"\n"
            "• ⭐ **Best sellers** — \"What's trending?\" or \"Top rated products\"\n"
            "• 📦 **Track orders** — \"Where is my order?\"\n"
            "• 🔄 **Returns** — \"How do I return an item?\"\n"
            "• 📞 **Contact** — Connect you with our support team\n\n"
            "Just ask away!",
            []
        )

    def _handle_order_track(self, _, user_id: int | None = None):
        if user_id:
            orders = (
                Order.query
                .filter_by(user_id=user_id)
                .order_by(Order.created_at.desc())
                .limit(3)
                .all()
            )
            if orders:
                latest = orders[0]
                return (
                    "📦 Here's your latest order update:\n\n"
                    f"• **Order #{latest.id}** is currently **{latest.status}**\n"
                    f"• It contains **{sum(item.quantity for item in latest.items)} item(s)**\n"
                    f"• Total: **${latest.total:.2f}**\n\n"
                    "You can view full order details in **My Orders**.",
                    []
                )

        return (
            "📦 To track your order:\n\n"
            "1. Go to **My Account → Orders**\n"
            "2. Click on your order to see real-time tracking\n\n"
            "**Shipping times:**\n"
            "• Standard: 3–7 business days (Free over $50)\n"
            "• Express: 1–2 business days ($9.99)\n\n"
            "Need help with a specific order number?",
            []
        )

    def _handle_availability(self, message: str, user_id: int | None = None):
        lowered = message.lower()
        category = None
        for key, mapped in {
            'electronic': 'Electronics',
            'fashion': 'Fashion',
            'beauty': 'Beauty',
            'home': 'Home',
            'sport': 'Sports',
        }.items():
            if key in lowered:
                category = mapped
                break

        query = Product.query
        if category:
            query = query.filter_by(category=category)

        all_products = query.all()
        total_count = len(all_products)
        in_stock = [product for product in all_products if product.in_stock]
        out_of_stock = total_count - len(in_stock)

        if category:
            reply = (
                f"📦 In **{category}**, we currently have **{len(in_stock)}** product(s) available"
                f" and **{out_of_stock}** out of stock."
            )
        else:
            reply = (
                f"📦 We currently have **{len(in_stock)}** product(s) available across the store"
                f" and **{out_of_stock}** out of stock."
            )

        return (reply, in_stock[:3])

    def _handle_returns(self, _, user_id: int | None = None):
        return (
            "🔄 **30-Day Return Policy**\n\n"
            "• Items must be unused and in original packaging\n"
            "• Go to **My Orders** and click 'Return Item'\n"
            "• Free return shipping on all orders\n"
            "• Refunds processed in **5–7 business days**\n\n"
            "If your order was delivered recently, you can start the return from **My Orders** right away.",
            []
        )

    def _handle_price(self, message: str):
        products = self._search_db(badge_filter='Sale')
        if products:
            return ("💰 Here are our best deals and sale items right now:", products[:3])
        return (
            "💰 We always have great prices! Use the **filters** on our Shop page to sort by price.\n\n"
            "Type the name of a product and I'll find the best options for you!",
            []
        )

    def _handle_search(self, message: str):
        # Extract the search query by removing intent keywords
        query = re.sub(
            r'\b(show me|find|search for|looking for|i want|i need|recommend|suggest|give me)\b', '',
            message, flags=re.IGNORECASE
        ).strip()
        if not query:
            return ("What product are you looking for? Just describe it and I'll find it! 🔍", [])

        products = self._search_db(query=query)
        if products:
            return (f"✨ Here are products matching **\"{query}\"**:", products[:3])
        return (
            f"I couldn't find exact matches for **\"{query}\"**. "
            "Try searching on our [Shop page](/products) with different keywords!",
            []
        )

    def _handle_best_sellers(self, _):
        products = self._search_db(sort='rating')
        if products:
            return ("⭐ Here are our **top-rated** products loved by customers:", products[:3])
        return ("Check out our Shop page filtered by **Top Rated** to see bestsellers!", [])

    def _handle_new_arrivals(self, _):
        products = self._search_db(badge_filter='New')
        if products:
            return ("🆕 Fresh arrivals just in — check these out:", products[:3])
        return ("Browse our [Shop](/products) and sort by **Newest** to see the latest additions!", [])

    def _handle_category(self, message: str):
        cat_map = {
            'electronic': 'Electronics', 'watch': 'Electronics',
            'fashion': 'Fashion', 'clothes': 'Fashion', 'shoe': 'Fashion',
            'wallet': 'Fashion', 'bag': 'Fashion',
            'beauty': 'Beauty', 'makeup': 'Beauty', 'perfume': 'Beauty',
            'home': 'Home', 'sport': 'Sports',
        }
        lowered = message.lower()
        category = next((v for k, v in cat_map.items() if k in lowered), None)

        if category:
            products = self._search_db(category=category)
            if products:
                return (f"🛍 Here are some great **{category}** picks:", products[:3])

        return (
            "We have amazing products across:\n"
            "• 💻 Electronics\n• 👗 Fashion\n• 💄 Beauty\n• 🏠 Home & Living\n• ⚽ Sports\n\n"
            "Which category interests you?",
            []
        )

    def _handle_unknown(self, message: str):
        # Last-resort: try a product search with the raw message
        products = self._search_db(query=message)
        if products:
            return ("I found some products that might interest you:", products[:3])
        return (
            "I'm not quite sure about that. 🤔 Try asking me to:\n"
            "• **Find a product** — \"Show me laptops\"\n"
            "• **Check deals** — \"What's on sale?\"\n"
            "• **Track an order** — \"Where is my package?\"\n\n"
            "Or type **help** for everything I can do!",
            []
        )

    # ── DB search helper ───────────────────────────────────────

    def _search_db(self, query: str = None, category: str = None,
                   badge_filter: str = None, sort: str = None) -> List:
        try:
            q = Product.query
            if category:     q = q.filter_by(category=category)
            if badge_filter: q = q.filter_by(badge=badge_filter)
            if query:
                q = q.filter(
                    Product.name.ilike(f'%{query}%') |
                    Product.description.ilike(f'%{query}%') |
                    Product.tags.ilike(f'%{query}%')
                )
            if sort == 'rating': q = q.order_by(Product.rating.desc())
            return q.limit(5).all()
        except Exception:
            return []
