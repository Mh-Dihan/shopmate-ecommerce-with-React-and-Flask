from . import db
import json
from urllib.parse import parse_qs, quote, urlparse


def _normalize_image_value(value: str) -> str:
    image = (value or '').strip()
    if not image:
        return '/assets/images/product-1.svg'

    if image.startswith(('http://', 'https://', 'data:', 'blob:')):
        parsed = urlparse(image)

        if 'drive.google.com' in parsed.netloc:
            parts = [part for part in parsed.path.split('/') if part]
            if 'file' in parts and 'd' in parts:
                file_index = parts.index('d')
                if file_index + 1 < len(parts):
                    image = f"https://drive.google.com/uc?export=view&id={parts[file_index + 1]}"
            else:
                query = parse_qs(parsed.query)
                if query.get('id'):
                    image = f"https://drive.google.com/uc?export=view&id={query['id'][0]}"

        if 'dropbox.com' in parsed.netloc:
            query = parse_qs(parsed.query)
            query.pop('dl', None)
            query['raw'] = ['1']
            query_string = '&'.join(f'{key}={value[0]}' for key, value in query.items())
            image = f"{parsed.scheme}://{parsed.netloc}{parsed.path}?{query_string}"

        return quote(image, safe=':/?&=#.%+-_')

    if image.startswith('/'):
        return quote(image, safe='/?&=#.%+-_')

    if image.startswith('assets/'):
        return quote(f'/{image}', safe='/?&=#.%+-_')

    return quote(f'/assets/images/{image}', safe='/?&=#.%+-_')


class Product(db.Model):
    __tablename__ = 'products'

    id            = db.Column(db.Integer, primary_key=True)
    name          = db.Column(db.String(200), nullable=False)
    price         = db.Column(db.Float, nullable=False)
    original_price= db.Column(db.Float, nullable=True)
    category      = db.Column(db.String(80), nullable=False, index=True)
    description   = db.Column(db.Text, nullable=False)
    image         = db.Column(db.String(300), nullable=False)
    rating        = db.Column(db.Float, default=4.0)
    review_count  = db.Column(db.Integer, default=0)
    tags          = db.Column(db.Text, default='[]')   # JSON array
    in_stock      = db.Column(db.Boolean, default=True)
    badge         = db.Column(db.String(20), nullable=True)

    def get_tags(self):
        try:    return json.loads(self.tags)
        except: return []

    def to_dict(self):
        return {
            'id':            self.id,
            'name':          self.name,
            'price':         self.price,
            'originalPrice': self.original_price,
            'category':      self.category,
            'description':   self.description,
            'image':         _normalize_image_value(self.image),
            'rating':        self.rating,
            'reviewCount':   self.review_count,
            'tags':          self.get_tags(),
            'inStock':       self.in_stock,
            'badge':         None if self.badge == 'Hot' else self.badge,
        }


# ── Seed data ──────────────────────────────────────────────────
SEED_PRODUCTS = [
    dict(name='Classic Luxury Watch',      price=299.99, original_price=399.99, category='Electronics', rating=4.8, review_count=234, tags='["watch","luxury","accessory"]',  in_stock=True,  badge='Sale',    image='/assets/images/product-1.svg',  description='Timeless elegance meets modern precision. Swiss movement with sapphire crystal glass and 316L stainless steel case. Water resistant to 50m.'),
    dict(name='Ocean Runner Sneakers',     price=129.99,                        category='Fashion',     rating=4.6, review_count=189, tags='["sneakers","shoes","sport"]',    in_stock=True,  badge='New',     image='/assets/images/product-2.svg',  description='Lightweight performance sneakers with responsive foam cushioning. Perfect for both athletic and casual wear. Breathable mesh upper.'),
    dict(name='Eco Trail Backpack',        price=89.99,                         category='Sports',      rating=4.7, review_count=156, tags='["backpack","eco","travel"]',      in_stock=True,  badge=None,      image='/assets/images/product-3.svg',  description='Sustainable 30L backpack made from recycled ocean plastics. Ergonomic design with laptop sleeve and hydration compatibility.'),
    dict(name='Rose Bloom Perfume',        price=199.99, original_price=249.99, category='Beauty',      rating=4.9, review_count=412, tags='["perfume","fragrance","beauty"]', in_stock=True,  badge=None,      image='/assets/images/product-4.svg',  description='A sophisticated floral fragrance with notes of Bulgarian rose, jasmine and sandalwood. 100ml Eau de Parfum. Long-lasting 12hr wear.'),
    dict(name='Gold Hoop Earrings',        price=149.99,                        category='Fashion',     rating=4.5, review_count=98,  tags='["earrings","gold","jewelry"]',   in_stock=True,  badge='New',     image='/assets/images/product-5.svg',  description='18K gold plated hoop earrings with diamond-cut texture. Hypoallergenic sterling silver base. Diameter: 40mm.'),
    dict(name='Teal Polarized Sunglasses', price=79.99,                         category='Fashion',     rating=4.4, review_count=67,  tags='["sunglasses","eyewear","summer"]',in_stock=True,  badge=None,      image='/assets/images/product-6.svg',  description='UV400 polarized lenses in classic aviator frame. Lightweight TR90 frame. Includes hard case and cleaning cloth.'),
    dict(name='Oversized Cloud Hoodie',    price=69.99,  original_price=89.99,  category='Fashion',     rating=4.7, review_count=321, tags='["hoodie","casual","comfort"]',   in_stock=True,  badge='Sale',    image='/assets/images/product-7.svg',  description='Ultra-soft 400GSM French terry cotton blend hoodie. Dropped shoulders, kangaroo pocket and adjustable drawstring. Unisex fit.'),
    dict(name='Leather Bifold Wallet',     price=59.99,                         category='Fashion',     rating=4.6, review_count=145, tags='["wallet","leather","accessory"]',in_stock=True,  badge=None,      image='/assets/images/product-8.svg',  description='Full-grain Italian leather wallet with RFID blocking technology. 6 card slots, 2 bill compartments, slim profile design.'),
    dict(name='Jade Ceramic Plant Pot',    price=39.99,                         category='Home',        rating=4.8, review_count=203, tags='["pot","home","plants","ceramic"]',in_stock=True,  badge=None,      image='/assets/images/product-9.svg',  description='Hand-thrown ceramic pot with jade glaze finish. Drainage hole with bamboo tray included. Perfect for succulents. 6" diameter.'),
    dict(name='Velvet Matte Lipstick',     price=29.99,                         category='Beauty',      rating=4.5, review_count=567, tags='["lipstick","makeup","beauty"]',  in_stock=True,  badge=None,      image='/assets/images/product-10.svg', description='Long-wearing matte formula with moisturising vitamin E complex. 8hr wear, no-transfer finish. Cruelty-free.'),
    dict(name='Slim Fit Denim Jeans',      price=89.99,                         category='Fashion',     rating=4.4, review_count=289, tags='["jeans","denim","pants"]',       in_stock=False, badge=None,      image='/assets/images/product-11.svg', description='Premium stretch denim with 2% elastane for ultimate comfort. Classic 5-pocket design. Sustainable wash process.'),
    dict(name='Walnut Photo Frame Set',    price=49.99,                         category='Home',        rating=4.7, review_count=134, tags='["frame","home","decor","wood"]',  in_stock=True,  badge='Limited', image='/assets/images/product-12.svg', description='Set of 3 solid walnut wood frames in 4x6", 5x7", 8x10" sizes. Wall-mount or tabletop display.'),
]
