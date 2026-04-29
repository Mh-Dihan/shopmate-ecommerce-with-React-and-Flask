import json
from collections import Counter, defaultdict
from typing import Dict


class RecommendationEngine:
    """
    Lightweight recommendation system that avoids compiled dependencies.
    It keeps the same public API used by the Flask routes.
    """

    def __init__(self):
        self._events: Dict[str, Dict[int, float]] = defaultdict(lambda: defaultdict(float))
        self._user_history: Dict[int, Dict[int, float]] = defaultdict(lambda: defaultdict(float))

    def trending(self, products, n: int = 8):
        if not products:
            return []
        scored = [(p, self._wilson_score(p.rating, p.review_count)) for p in products]
        scored.sort(key=lambda item: item[1], reverse=True)
        return [product for product, _ in scored[:n]]

    def content_based(self, target, candidates, n: int = 4):
        ranked = []
        target_terms = self._tokenize(target)

        for product in candidates:
            product_terms = self._tokenize(product)
            overlap = len(target_terms & product_terms)
            total_terms = len(target_terms | product_terms) or 1
            score = overlap / total_terms

            if product.category == target.category:
                score += 0.25

            if getattr(target, 'badge', None) and target.badge == getattr(product, 'badge', None):
                score += 0.1

            ranked.append((product, score))

        ranked.sort(key=lambda item: item[1], reverse=True)
        return [product for product, _ in ranked[:n]]

    def collaborative(self, user_id: int, products, n: int = 4):
        user_prefs = self._user_history.get(user_id, {})
        if len(user_prefs) < 2:
            return self.trending(products, n)

        cat_counts: Dict[str, float] = defaultdict(float)
        for product in products:
            score = user_prefs.get(product.id, 0)
            if score > 0:
                cat_counts[product.category] += score

        def score_product(product):
            base = user_prefs.get(product.id, 0)
            cat = cat_counts.get(product.category, 0) * 0.3
            trend = self._wilson_score(product.rating, product.review_count) * 0.2
            return base + cat + trend

        scored = [(product, score_product(product)) for product in products if product.id not in user_prefs]
        scored.sort(key=lambda item: item[1], reverse=True)
        result = [product for product, _ in scored[:n]]

        if len(result) < n:
            trending = self.trending(products, n * 2)
            seen = {product.id for product in result}
            extras = [product for product in trending if product.id not in seen]
            result += extras[: n - len(result)]

        return result[:n]

    def record_event(self, product_id: int, event: str, user_id: int = None):
        weights = {'view': 1.0, 'click': 2.0, 'add_to_cart': 3.0, 'purchase': 5.0}
        weight = weights.get(event, 1.0)
        self._events[event][product_id] += weight
        if user_id:
            self._user_history[user_id][product_id] += weight

    @staticmethod
    def _wilson_score(rating: float, count: int) -> float:
        if count == 0:
            return 0.0
        n = count
        p = rating / 5.0
        z = 1.96
        denom = 1 + z * z / n
        centre = p + z * z / (2 * n)
        spread = z * ((p * (1 - p) + z * z / (4 * n)) / n) ** 0.5
        return (centre - spread) / denom

    @staticmethod
    def _tokenize(product):
        terms = []
        tags = json.loads(product.tags) if isinstance(product.tags, str) else (product.tags or [])
        terms.extend(str(product.name).lower().split())
        terms.extend(str(product.description).lower().split())
        terms.extend(str(product.category).lower().split())
        terms.extend(str(tag).lower() for tag in tags)
        counts = Counter(term.strip('.,!?"\'()[]{}') for term in terms if term)
        return {term for term, count in counts.items() if count >= 1}
