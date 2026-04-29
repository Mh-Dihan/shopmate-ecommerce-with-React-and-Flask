from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, verify_jwt_in_request
from models.product import Product
from services.recommendation_engine import RecommendationEngine

recs_bp = Blueprint('recommendations', __name__, url_prefix='/api/recommendations')
engine  = RecommendationEngine()


@recs_bp.get('/')
def get_recommendations():
    # Optional auth
    user_id = None
    try:
        verify_jwt_in_request(optional=True)
        from flask_jwt_extended import get_jwt_identity
        uid = get_jwt_identity()
        if uid: user_id = int(uid)
    except Exception:
        pass

    products = Product.query.all()
    if not products:
        return jsonify({'products': [], 'reason': 'No products available', 'type': 'trending'})

    if user_id:
        recs   = engine.collaborative(user_id, products)
        reason = 'Based on your browsing history'
        kind   = 'collaborative'
    else:
        recs   = engine.trending(products)
        reason = 'Trending picks right now'
        kind   = 'trending'

    return jsonify({
        'products': [p.to_dict() for p in recs[:4]],
        'reason':   reason,
        'type':     kind,
    })


@recs_bp.get('/similar/<int:product_id>')
def get_similar(product_id):
    product  = Product.query.get_or_404(product_id)
    all_prods = Product.query.filter(Product.id != product_id).all()
    similar  = engine.content_based(product, all_prods)
    return jsonify({
        'products': [p.to_dict() for p in similar[:4]],
        'reason':   'Customers who viewed this also liked',
        'type':     'similar',
    })


@recs_bp.get('/trending')
def get_trending():
    products = Product.query.all()
    trending = engine.trending(products)
    return jsonify({
        'products': [p.to_dict() for p in trending[:8]],
        'reason':   'Most popular products right now',
        'type':     'trending',
    })


@recs_bp.post('/track')
def track_event():
    # Record view/click events for future collaborative filtering
    data       = request.get_json()
    product_id = data.get('product_id')
    event      = data.get('event', 'view')
    engine.record_event(product_id, event)
    return jsonify({'success': True})
