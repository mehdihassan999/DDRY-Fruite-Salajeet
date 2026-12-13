import React from 'react';
import { Product } from '../../types';
import { useApp } from '../../context/AppContext';
import { Heart, Plus } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  onSelect: (slug: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect }) => {
  const { formatPrice, addToCart, toggleWishlist, isWishlisted } = useApp();
  const wishlisted = isWishlisted(product.id);

  const categoryLabel =
    product.category === 'SALAJEET'
      ? 'Salajeet'
      : product.category === 'MOUNTAIN_FOODS'
      ? 'Dry Fruits'
      : 'Wellness';

  return (
    <div
      onClick={() => onSelect(product.slug)}
      className="group cursor-pointer bg-white rounded-xl border border-[#E5E5E0] hover:border-[#141413]/30 transition-all duration-200 flex flex-col justify-between overflow-hidden font-sans"
    >
      {/* Image Frame */}
      <div className="relative aspect-4/3 overflow-hidden bg-[#F4F4F2]">
        <img
          src={product.mainImage}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
          loading="lazy"
        />

        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          className={`absolute top-3 right-3 p-2 rounded-full transition-colors ${
            wishlisted
              ? 'bg-[#15332B] text-white'
              : 'bg-white/90 text-[#6E6E6A] hover:text-[#141413]'
          }`}
          aria-label="Save to Wishlist"
        >
          <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Product Info */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between text-[11px] text-[#6E6E6A] mb-1">
            <span className="truncate font-medium">{product.sellerName}</span>
            <span className="shrink-0">{categoryLabel}</span>
          </div>

          <h3 className="text-sm font-medium text-[#141413] leading-snug line-clamp-2 group-hover:text-[#15332B] transition-colors">
            {product.name}
          </h3>

          <p className="text-[11px] text-[#6E6E6A] mt-1">
            {product.valley}
          </p>
        </div>

        <div className="pt-3 border-t border-[#E5E5E0]/70 flex items-center justify-between gap-2">
          <div className="tabular-nums">
            <div className="text-sm font-semibold text-[#141413]">
              {formatPrice(product.pricePKR)}
            </div>
            {product.compareAtPricePKR && product.compareAtPricePKR > product.pricePKR && (
              <span className="text-[11px] text-[#6E6E6A] line-through">
                {formatPrice(product.compareAtPricePKR)}
              </span>
            )}
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              addToCart(product, 1);
            }}
            className="px-3 py-1.5 rounded-lg bg-[#F4F4F2] hover:bg-[#15332B] text-[#141413] hover:text-white text-xs font-medium flex items-center gap-1 transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </div>
  );
};
