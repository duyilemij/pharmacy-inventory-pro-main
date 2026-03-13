import { createContext, useContext, useState, useCallback, useRef, useEffect, ReactNode } from "react";
import { Product, MOCK_PRODUCTS } from "@/data/products";
import { Medication } from "@/data/prescriptions";
import { toast } from "@/hooks/use-toast";

export interface CartItem {
  productId: string;
  name: string;
  sku: string;
  unitPrice: number;
  costPrice: number;
  quantity: number;
  lineTotal: number;
  fromPrescription?: boolean;
  product: Product; // keep full ref for stock checks
}

interface CartContextType {
  cartItems: CartItem[];
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  addToCart: (product: Product, qty?: number, fromPrescription?: boolean) => void;
  removeFromCart: (productId: string) => void;
  updateQty: (productId: string, delta: number) => void;
  clearCart: () => void;
  loadPrescription: (medications: Medication[]) => number;
  subtotal: number;
  tax: number;
  total: number;
}

const TAX_RATE = 0;

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([...MOCK_PRODUCTS]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    channelRef.current = new BroadcastChannel("pos-customer-display");
    return () => channelRef.current?.close();
  }, []);

  const broadcastCart = useCallback((items: CartItem[], lastItem?: CartItem) => {
    const electron = (window as any).electronAPI?.isElectron ? (window as any).electronAPI : null;
    const payload = {
      items: items.map((i) => ({
        name: i.name,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
        lineTotal: i.lineTotal,
      })),
      lastScanned: lastItem
        ? { name: lastItem.name, unitPrice: lastItem.unitPrice, quantity: lastItem.quantity, lineTotal: lastItem.lineTotal }
        : null,
    };
    if (electron?.customerDisplay?.update) {
      electron.customerDisplay.update(payload.items, payload.lastScanned);
    }
    channelRef.current?.postMessage({ type: "UPDATE_ITEMS", payload });
  }, []);

  const broadcastClear = useCallback(() => {
    const electron = (window as any).electronAPI?.isElectron ? (window as any).electronAPI : null;
    if (electron?.customerDisplay?.clear) electron.customerDisplay.clear();
    channelRef.current?.postMessage({ type: "CLEAR" });
  }, []);

  const makeCartItem = (product: Product, qty: number, fromPrescription?: boolean): CartItem => ({
    productId: product.id,
    name: product.name,
    sku: product.sku,
    unitPrice: product.sellingPrice,
    costPrice: product.costPrice,
    quantity: qty,
    lineTotal: product.sellingPrice * qty,
    fromPrescription,
    product,
  });

  const addToCart = useCallback((product: Product, qty = 1, fromPrescription = false) => {
    if (product.stockQuantity <= 0) return;
    setCartItems((prev) => {
      const existing = prev.find((c) => c.productId === product.id);
      if (existing) {
        if (existing.quantity + qty > product.stockQuantity) {
          toast({ title: "Insufficient stock", description: `Only ${product.stockQuantity} available.`, variant: "destructive" });
          return prev;
        }
        const updated = prev.map((c) =>
          c.productId === product.id
            ? { ...c, quantity: c.quantity + qty, lineTotal: (c.quantity + qty) * c.unitPrice, fromPrescription: c.fromPrescription || fromPrescription }
            : c
        );
        broadcastCart(updated, updated.find((c) => c.productId === product.id));
        return updated;
      }
      const newItem = makeCartItem(product, qty, fromPrescription);
      const updated = [...prev, newItem];
      broadcastCart(updated, newItem);
      return updated;
    });
  }, [broadcastCart]);

  const removeFromCart = useCallback((productId: string) => {
    setCartItems((prev) => {
      const updated = prev.filter((c) => c.productId !== productId);
      broadcastCart(updated);
      return updated;
    });
  }, [broadcastCart]);

  const updateQty = useCallback((productId: string, delta: number) => {
    setCartItems((prev) => {
      const item = prev.find((c) => c.productId === productId);
      if (!item) return prev;
      const newQty = item.quantity + delta;
      if (newQty <= 0) {
        const updated = prev.filter((c) => c.productId !== productId);
        broadcastCart(updated);
        return updated;
      }
      if (newQty > item.product.stockQuantity) {
        toast({ title: "Insufficient stock", variant: "destructive" });
        return prev;
      }
      const updated = prev.map((c) =>
        c.productId === productId
          ? { ...c, quantity: newQty, lineTotal: newQty * c.unitPrice }
          : c
      );
      broadcastCart(updated, updated.find((c) => c.productId === productId));
      return updated;
    });
  }, [broadcastCart]);

  const clearCart = useCallback(() => {
    setCartItems([]);
    broadcastClear();
  }, [broadcastClear]);

  const loadPrescription = useCallback((medications: Medication[]): number => {
    let addedCount = 0;
    setCartItems((prev) => {
      let newCart = [...prev];
      for (const med of medications) {
        const matchedProduct = products.find(
          (p) => p.name.toLowerCase().includes(med.drugName.toLowerCase().split(" ")[0])
        );
        if (!matchedProduct || matchedProduct.stockQuantity <= 0) {
          toast({ title: `⚠ ${med.drugName} not found in inventory — add manually`, variant: "destructive" });
          continue;
        }
        const existing = newCart.find((c) => c.productId === matchedProduct.id);
        const qtyToAdd = Math.min(med.quantity, matchedProduct.stockQuantity - (existing?.quantity || 0));
        if (qtyToAdd <= 0) {
          toast({ title: `${med.drugName} — insufficient stock`, variant: "destructive" });
          continue;
        }
        if (existing) {
          newCart = newCart.map((c) =>
            c.productId === matchedProduct.id
              ? { ...c, quantity: c.quantity + qtyToAdd, lineTotal: (c.quantity + qtyToAdd) * c.unitPrice, fromPrescription: true }
              : c
          );
        } else {
          newCart.push(makeCartItem(matchedProduct, qtyToAdd, true));
        }
        addedCount++;
      }
      broadcastCart(newCart);
      return newCart;
    });
    return addedCount;
  }, [products, broadcastCart]);

  const subtotal = cartItems.reduce((sum, c) => sum + c.lineTotal, 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;

  return (
    <CartContext.Provider value={{ cartItems, products, setProducts, addToCart, removeFromCart, updateQty, clearCart, loadPrescription, subtotal, tax, total }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
