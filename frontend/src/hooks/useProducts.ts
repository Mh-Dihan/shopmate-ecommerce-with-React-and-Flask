import { useState, useEffect, useCallback } from 'react';
import { Product, FilterState } from '../types';
import { productAPI } from '../services/api';

// ── Mock data (backend fallback) ──────────────────────────────
export const MOCK_PRODUCTS: Product[] = [
  { id:1,  name:'Classic Luxury Watch',     price:299.99, originalPrice:399.99, category:'Electronics', description:'Timeless elegance meets modern precision. Swiss movement with sapphire crystal glass and 316L stainless steel case. Water resistant to 50m.',                     image:'/assets/images/ClassicLuxuryWatch.jpg',  rating:4.8, reviewCount:234, tags:['watch','luxury','accessory'],  inStock:true,  badge:'Sale' },
  { id:2,  name:'Ocean Runner Sneakers',    price:129.99,                        category:'Fashion',     description:'Lightweight performance sneakers with responsive foam cushioning. Perfect for both athletic and casual wear. Breathable mesh upper.',                        image:'/assets/images/OceanRunnerSneakers.jpg',  rating:4.6, reviewCount:189, tags:['sneakers','shoes','sport'],    inStock:true,  badge:'New' },
  { id:3,  name:'Eco Trail Backpack',       price:89.99,                         category:'Sports',      description:'Sustainable 30L backpack made from recycled ocean plastics. Ergonomic design with laptop sleeve and hydration compatibility.',                              image:'/assets/images/EcoTrailBackpack.jpg',  rating:4.7, reviewCount:156, tags:['backpack','eco','travel'],      inStock:true },
  { id:4,  name:'Rose Bloom Perfume',       price:199.99, originalPrice:249.99,  category:'Beauty',      description:'A sophisticated floral fragrance with notes of Bulgarian rose, jasmine and sandalwood. 100ml Eau de Parfum. Long-lasting 12hr wear.',                    image:'/assets/images/RoseBloomPerfume.jpg',  rating:4.9, reviewCount:412, tags:['perfume','fragrance','beauty'], inStock:true },
  { id:5,  name:'Gold Hoop Earrings',       price:149.99,                        category:'Fashion',     description:'18K gold plated hoop earrings with diamond-cut texture. Hypoallergenic sterling silver base. Diameter: 40mm.',                                           image:'/assets/images/GoldHoopEarrings.jpg',  rating:4.5, reviewCount:98,  tags:['earrings','gold','jewelry'],    inStock:true,  badge:'New' },
  { id:6,  name:'Teal Polarized Sunglasses',price:79.99,                         category:'Fashion',     description:'UV400 polarized lenses in a classic aviator frame. Lightweight TR90 frame. Includes hard case and cleaning cloth.',                                       image:'/assets/images/TealPolarizedSunglasses.jpg',  rating:4.4, reviewCount:67,  tags:['sunglasses','eyewear','summer'],inStock:true },
  { id:7,  name:'Oversized Cloud Hoodie',   price:69.99,  originalPrice:89.99,   category:'Fashion',     description:'Ultra-soft 400GSM French terry cotton blend hoodie. Dropped shoulders, kangaroo pocket and adjustable drawstring. Unisex fit.',                          image:'/assets/images/OversizedCloudHoodie.jpg',  rating:4.7, reviewCount:321, tags:['hoodie','casual','comfort'],    inStock:true,  badge:'Sale' },
  { id:8,  name:'Leather Bifold Wallet',    price:59.99,                         category:'Fashion',     description:'Full-grain Italian leather wallet with RFID blocking technology. 6 card slots, 2 bill compartments, slim profile design.',                              image:'/assets/images/LeatherBifoldWallet.jpg',  rating:4.6, reviewCount:145, tags:['wallet','leather','accessory'], inStock:true },
  { id:9,  name:'Jade Ceramic Plant Pot',   price:39.99,                         category:'Home',        description:'Hand-thrown ceramic pot with jade glaze finish. Drainage hole with bamboo tray included. Perfect for succulents or herbs. 6" diameter.',                 image:'/assets/images/JadeCeramicPlantPot.jpg',  rating:4.8, reviewCount:203, tags:['pot','home','plants','ceramic'], inStock:true },
  { id:10, name:'Velvet Matte Lipstick',    price:29.99,                         category:'Beauty',      description:'Long-wearing matte formula with moisturising vitamin E complex. 8hr wear, no-transfer finish. Available in 24 shades. Cruelty-free.',                    image:'/assets/images/VelvetMatteLipstick.jpg', rating:4.5, reviewCount:567, tags:['lipstick','makeup','beauty'],   inStock:true },
  { id:11, name:'Slim Fit Denim Jeans',     price:89.99,                         category:'Fashion',     description:'Premium stretch denim with 2% elastane for ultimate comfort. Classic 5-pocket design. Sustainable wash process saves 70% water.',                        image:'/assets/images/SlimFitDenimJeans.jpg', rating:4.4, reviewCount:289, tags:['jeans','denim','pants'],        inStock:false },
  { id:12, name:'Walnut Photo Frame Set',   price:49.99,                         category:'Home',        description:'Set of 3 solid walnut wood frames in 4x6", 5x7", 8x10" sizes. Wall-mount or tabletop display. Includes mounting hardware.',                            image:'/assets/images/PhotoFrame.jpg', rating:4.7, reviewCount:134, tags:['frame','home','decor','wood'],   inStock:true,  badge:'Limited' },
];

// ── Hook ──────────────────────────────────────────────────────
const defaultFilter: FilterState = {
  category: 'All', minPrice: 0, maxPrice: 1000, rating: 0,
  sortBy: 'featured', searchQuery: '',
};

interface UseProductsReturn {
  products: Product[];
  filteredProducts: Product[];
  isLoading: boolean;
  error: string | null;
  filter: FilterState;
  setFilter: React.Dispatch<React.SetStateAction<FilterState>>;
  refetch: () => void;
}

export function useProducts(): UseProductsReturn {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterState>(defaultFilter);

  const fetchProducts = useCallback(async () => {
    setIsLoading(true); setError(null);
    try {
      const res = await productAPI.getAll({
        category: filter.category !== 'All' ? filter.category : undefined,
        minPrice: filter.minPrice, maxPrice: filter.maxPrice,
        search: filter.searchQuery || undefined,
      });
      setProducts(res.data);
    } catch {
      setProducts(MOCK_PRODUCTS);
    } finally { setIsLoading(false); }
  }, [filter.category, filter.minPrice, filter.maxPrice, filter.searchQuery]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const filteredProducts = products
    .filter((p) => {
      if (filter.category !== 'All' && p.category !== filter.category) return false;
      if (p.price < filter.minPrice || p.price > filter.maxPrice) return false;
      if (filter.rating > 0 && p.rating < filter.rating) return false;
      if (filter.searchQuery) {
        const q = filter.searchQuery.toLowerCase();
        return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) ||
               p.tags.some((t) => t.includes(q));
      }
      return true;
    })
    .sort((a, b) => {
      switch (filter.sortBy) {
        case 'price-asc': return a.price - b.price;
        case 'price-desc': return b.price - a.price;
        case 'rating': return b.rating - a.rating;
        case 'newest': return b.id - a.id;
        default: return 0;
      }
    });

  return { products, filteredProducts, isLoading, error, filter, setFilter, refetch: fetchProducts };
}
