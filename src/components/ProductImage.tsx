import React, { useState } from 'react';
import { Package, Footprints, ShoppingBag, Headphones, Sparkles, Glasses, Shirt } from 'lucide-react';
import type { ProductCategory } from '../types/store';

interface ProductImageProps {
  src?: string;
  alt: string;
  category: ProductCategory;
  className?: string;
}

function getCategoryIcon(category: ProductCategory) {
  switch (category) {
    case 'Footwear':
      return Footprints;
    case 'Bags':
      return ShoppingBag;
    case 'Electronics':
      return Headphones;
    case 'Skincare':
      return Sparkles;
    case 'Accessories':
      return Glasses;
    case 'Apparel':
      return Shirt;
    default:
      return Package;
  }
}

export const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  category,
  className = 'w-full h-full object-cover',
}) => {
  const [hasError, setHasError] = useState(false);
  const Icon = getCategoryIcon(category);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-800/90 text-slate-500 ${className}`}
        aria-label={alt}
      >
        <Icon className="w-7 h-7 stroke-[1.6]" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
      loading="lazy"
    />
  );
};
