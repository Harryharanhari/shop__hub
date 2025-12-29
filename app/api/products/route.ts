import { NextRequest, NextResponse } from 'next/server';
import { getAllProducts, getProductById, searchProducts, getProductsByCategory } from '@/lib/products';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');
    const search = searchParams.get('search');
    const category = searchParams.get('category');

    if (id) {
      const product = getProductById(id);
      if (!product) {
        return NextResponse.json(
          { error: 'Product not found' },
          { status: 404 }
        );
      }
      return NextResponse.json(product);
    }

    if (search) {
      const products = searchProducts(search);
      return NextResponse.json(products);
    }

    if (category) {
      const products = getProductsByCategory(category);
      return NextResponse.json(products);
    }

    const products = getAllProducts();
    return NextResponse.json(products);
  } catch (error) {
    console.error('Error in products API:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}


