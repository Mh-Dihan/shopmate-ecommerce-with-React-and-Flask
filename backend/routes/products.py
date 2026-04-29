from flask import Blueprint, request, jsonify
from models import db
from models.product import Product

products_bp = Blueprint('products', __name__, url_prefix='/api/products')


@products_bp.get('')
@products_bp.get('/')
def get_products():
    q        = Product.query
    category = request.args.get('category')
    search   = request.args.get('search', '').strip()
    min_p    = request.args.get('minPrice', 0, type=float)
    max_p    = request.args.get('maxPrice', 9999, type=float)
    sort     = request.args.get('sortBy', 'featured')
    page     = request.args.get('page', 1, type=int)
    limit    = request.args.get('limit', 20, type=int)

    if category: q = q.filter_by(category=category)
    if search:   q = q.filter(Product.name.ilike(f'%{search}%') | Product.description.ilike(f'%{search}%'))
    q = q.filter(Product.price.between(min_p, max_p))

    if sort == 'price-asc':  q = q.order_by(Product.price.asc())
    elif sort == 'price-desc': q = q.order_by(Product.price.desc())
    elif sort == 'rating':     q = q.order_by(Product.rating.desc())
    elif sort == 'newest':     q = q.order_by(Product.id.desc())

    total   = q.count()
    results = q.offset((page - 1) * limit).limit(limit).all()

    return jsonify({
        'success': True,
        'data': [p.to_dict() for p in results],
        'pagination': {'page': page, 'limit': limit, 'total': total, 'totalPages': -(-total // limit)},
    })


@products_bp.get('/categories')
def get_categories():
    rows = db.session.query(Product.category).distinct().all()
    return jsonify({'success': True, 'data': [r[0] for r in rows]})


@products_bp.get('/search')
def search_products():
    q_str = request.args.get('q', '').strip()
    if not q_str:
        return jsonify({'success': True, 'data': []})
    results = Product.query.filter(
        Product.name.ilike(f'%{q_str}%') |
        Product.description.ilike(f'%{q_str}%') |
        Product.tags.ilike(f'%{q_str}%')
    ).limit(10).all()
    return jsonify({'success': True, 'data': [p.to_dict() for p in results]})


@products_bp.get('/<int:product_id>')
def get_product(product_id):
    product = Product.query.get_or_404(product_id)
    return jsonify({'success': True, 'data': product.to_dict()})
