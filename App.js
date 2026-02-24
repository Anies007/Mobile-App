import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Image,
  TouchableOpacity,
  SafeAreaView,
  StatusBar as RNStatusBar,
  Platform,
  Alert,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  ActivityIndicator
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

// Firebase Imports
import { collection, addDoc, getDocs, deleteDoc, doc, onSnapshot, query, orderBy, Timestamp } from 'firebase/firestore';
import { db } from './firebaseConfig';

// --- Constants ---
const COLORS = {
  primary: '#4F46E5',
  secondary: '#10B981',
  background: '#F9FAFB',
  white: '#FFFFFF',
  textDark: '#111827',
  textLight: '#6B7280',
  danger: '#EF4444',
  border: '#E5E7EB',
  purple: '#8B5CF6'
};

export default function App() {
  const [userRole, setUserRole] = useState('user'); // 'user' or 'admin'
  const [currentScreen, setCurrentScreen] = useState('home');
  const [cart, setCart] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- Firebase Sync ---
  useEffect(() => {
    setLoading(true);
    // 1. Sync Products Real-time
    const q = query(collection(db, "products"));
    const unsubscribeProducts = onSnapshot(q, (snapshot) => {
      const productsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      console.log("Fetched Products:", productsData.length);
      setProducts(productsData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching products:", error);
      Alert.alert("Sync Error", "Could not fetch products. Check your Firebase Rules (Read permission).");
      setLoading(false);
    });

    // 2. Sync Orders Real-time (Only strictly needed for admin, but keeping here for simplicity)
    const qOrders = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    const unsubscribeOrders = onSnapshot(qOrders, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setOrders(ordersData);
    }, (error) => console.log("Order fetch error:", error));

    return () => {
      unsubscribeProducts();
      unsubscribeOrders();
    };
  }, []);

  // --- Actions ---

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
      setCart(cart.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item));
    } else {
      setCart([...cart, { ...product, qty: 1 }]);
    }
    Alert.alert("Added", `${product.name} added to cart.`);
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
  };

  const handleCheckout = async (customerDetails) => {
    if (cart.length === 0) return;

    setLoading(true);
    try {
      const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
      await addDoc(collection(db, "orders"), {
        customer: customerDetails,
        items: cart,
        total: total,
        status: 'Pending',
        createdAt: Timestamp.now()
      });

      Alert.alert("Success", "Your order has been placed!");
      setCart([]);
      setCurrentScreen('home');
    } catch (e) {
      Alert.alert("Error", "Could not place order. Check your internet or API key.");
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = (id) => {
    Alert.alert("Confirm Delete", "Remove this product?", [
      { text: "Cancel" },
      {
        text: "Delete", style: 'destructive', onPress: async () => {
          try {
            await deleteDoc(doc(db, "products", id));
          } catch (e) {
            Alert.alert("Error", "Failed to delete.");
          }
        }
      }
    ]);
  };

  const handleAddProduct = async (newProduct) => {
    setLoading(true);
    try {
      await addDoc(collection(db, "products"), {
        ...newProduct,
        price: parseFloat(newProduct.price),
        createdAt: Timestamp.now()
      });
      Alert.alert("Success", "Product added successfully");
      setCurrentScreen('admin');
    } catch (e) {
      Alert.alert("Error", "Failed to add product. " + e.message);
    } finally {
      setLoading(false);
    }
  };

  // --- Components ---

  const Header = () => (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => setCurrentScreen('home')}>
        <Text style={styles.logoText}>Fire<Text style={{ color: COLORS.primary }}>Shop</Text></Text>
      </TouchableOpacity>

      <View style={styles.headerIcons}>
        <TouchableOpacity
          style={[styles.roleBadge, userRole === 'admin' && { backgroundColor: COLORS.purple }]}
          onPress={() => {
            const newRole = userRole === 'user' ? 'admin' : 'user';
            setUserRole(newRole);
            setCurrentScreen(newRole === 'admin' ? 'admin' : 'home');
          }}
        >
          <Text style={[styles.roleText, userRole === 'admin' && { color: 'white' }]}>
            {userRole === 'admin' ? 'Admin Mode' : 'Guest Mode'}
          </Text>
        </TouchableOpacity>

        {userRole === 'user' && (
          <TouchableOpacity style={styles.cartBtn} onPress={() => setCurrentScreen('cart')}>
            <Ionicons name="cart-outline" size={24} color={COLORS.textDark} />
            {cart.length > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{cart.length}</Text></View>}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const AddProductForm = () => {
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [img, setImg] = useState('https://via.placeholder.com/300');
    const [desc, setDesc] = useState('');

    return (
      <ScrollView style={styles.formContainer}>
        <View style={styles.screenHeader}>
          <TouchableOpacity onPress={() => setCurrentScreen('admin')}><Ionicons name="arrow-back" size={24} /></TouchableOpacity>
          <Text style={styles.screenTitle}>Add New Product</Text>
          <View style={{ width: 24 }} />
        </View>

        <Text style={styles.label}>Product Name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Wireless Mouse" />

        <Text style={styles.label}>Price ($)</Text>
        <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="e.g. 49.99" />

        <Text style={styles.label}>Image URL</Text>
        <TextInput style={styles.input} value={img} onChangeText={setImg} placeholder="https://..." />

        <Text style={styles.label}>Description</Text>
        <TextInput style={[styles.input, { height: 80 }]} value={desc} onChangeText={setDesc} multiline placeholder="Product details..." />

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => handleAddProduct({ name, price, image: img, description: desc })}
        >
          <Text style={styles.primaryBtnText}>Publish Product</Text>
        </TouchableOpacity>
      </ScrollView>
    )
  };

  const AdminDashboard = () => (
    <View style={{ flex: 1 }}>
      <View style={styles.adminHeader}>
        <Text style={styles.adminTitle}>Admin Dashboard</Text>
        <TouchableOpacity style={styles.addMiniBtn} onPress={() => setCurrentScreen('add_product')}>
          <Ionicons name="add" size={20} color="white" />
          <Text style={{ color: 'white', fontWeight: '600', marginLeft: 4 }}>Add Product</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={{ padding: 20 }}>
        {/* Stats */}
        <View style={styles.statGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{products.length}</Text>
            <Text style={styles.statLabel}>Active Products</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#EEF2FF' }]}>
            <Text style={[styles.statNum, { color: COLORS.primary }]}>{orders.length}</Text>
            <Text style={styles.statLabel}>Total Orders</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#ECFDF5' }]}>
            <Text style={[styles.statNum, { color: COLORS.secondary }]}>
              ${orders.reduce((acc, order) => acc + (order.total || 0), 0).toFixed(0)}
            </Text>
            <Text style={styles.statLabel}>Total Revenue</Text>
          </View>
        </View>

        {/* Inventory */}
        <Text style={styles.sectionTitle}>Inventory</Text>
        {products.map(p => (
          <View key={p.id} style={styles.adminListItem}>
            <Image source={{ uri: p.image }} style={styles.thumb} />
            <View style={{ flex: 1, paddingHorizontal: 10 }}>
              <Text style={styles.itemName}>{p.name}</Text>
              <Text style={styles.itemSub}>${p.price}</Text>
            </View>
            <TouchableOpacity onPress={() => handleDeleteProduct(p.id)}>
              <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
            </TouchableOpacity>
          </View>
        ))}

        <View style={{ height: 20 }} />

        {/* Orders */}
        <Text style={styles.sectionTitle}>Recent Orders</Text>
        {orders.map(o => (
          <View key={o.id} style={styles.orderCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={styles.orderId}>Order #{o.id.slice(0, 6)}</Text>
              <Text style={styles.orderStatus}>{o.status}</Text>
            </View>
            <Text style={styles.orderCustomer}>{o.customer?.name} - {o.customer?.city}</Text>
            <View style={styles.divider} />
            {o.items && o.items.map((item, idx) => (
              <Text key={idx} style={styles.orderItemText}>• {item.qty}x {item.name}</Text>
            ))}
            <Text style={styles.orderTotal}>Total: ${o.total?.toFixed(2)}</Text>
          </View>
        ))}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );

  const CheckoutScreen = () => {
    const [name, setName] = useState('');
    const [city, setCity] = useState('');

    return (
      <View style={{ flex: 1, padding: 20 }}>
        <View style={styles.screenHeader}>
          <TouchableOpacity onPress={() => setCurrentScreen('cart')}><Ionicons name="arrow-back" size={24} /></TouchableOpacity>
          <Text style={styles.screenTitle}>Checkout</Text>
          <View />
        </View>
        <Text style={{ marginBottom: 20, color: COLORS.textLight }}>Fill in your details to complete the order.</Text>

        <TextInput style={styles.input} placeholder="Full Name" value={name} onChangeText={setName} />
        <TextInput style={styles.input} placeholder="City / Address" value={city} onChangeText={setCity} />

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => handleCheckout({ name, city })}
        >
          <Text style={styles.primaryBtnText}>Confirm Order (${cart.reduce((a, b) => a + (b.price * b.qty), 0).toFixed(2)})</Text>
        </TouchableOpacity>
      </View>
    )
  };

  // --- Main Render ---

  if (loading && products.length === 0 && orders.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={{ marginTop: 10, color: COLORS.textDark }}>Connecting to Store...</Text>
        <Text style={{ fontSize: 10, color: COLORS.textLight, marginTop: 20, textAlign: 'center' }}>
          Note: Ensure firebaseConfig.js has valid keys.{'\n'}If stuck, check console logs.
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />

      {currentScreen === 'home' && (
        <>
          <Header />
          <FlatList
            data={products}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <View style={styles.productCard}>
                <Image source={{ uri: item.image }} style={styles.productImg} />
                <View style={styles.productContent}>
                  <Text style={styles.productName}>{item.name}</Text>
                  <Text numberOfLines={2} style={styles.productDesc}>{item.description}</Text>
                  <View style={styles.priceRow}>
                    <Text style={styles.priceText}>${item.price}</Text>
                    <TouchableOpacity style={styles.addBtn} onPress={() => addToCart(item)}>
                      <Text style={styles.addBtnText}>+ Add</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
            contentContainerStyle={{ padding: 20 }}
            ListEmptyComponent={
              <View style={{ padding: 40, alignItems: 'center' }}>
                <Ionicons name="cube-outline" size={60} color="#ddd" />
                <Text style={{ color: '#999', marginTop: 10 }}>No products found.</Text>
                <Text style={{ color: '#999', fontSize: 12 }}>Switch to Admin Mode to add some!</Text>
              </View>
            }
          />
        </>
      )}

      {currentScreen === 'cart' && (
        <View style={{ flex: 1, padding: 20 }}>
          <View style={styles.screenHeader}>
            <TouchableOpacity onPress={() => setCurrentScreen('home')}><Ionicons name="arrow-back" size={24} /></TouchableOpacity>
            <Text style={styles.screenTitle}>My Cart</Text>
            <View />
          </View>
          <FlatList
            data={cart}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <View style={styles.cartItem}>
                <Text style={{ flex: 1, fontWeight: '600' }}>{item.name} (x{item.qty})</Text>
                <Text style={{ fontWeight: 'bold' }}>${(item.price * item.qty).toFixed(2)}</Text>
                <TouchableOpacity onPress={() => removeFromCart(item.id)} style={{ marginLeft: 10 }}>
                  <Ionicons name="close" size={20} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            )}
          />
          {cart.length > 0 &&
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setCurrentScreen('checkout')}>
              <Text style={styles.primaryBtnText}>Checkout</Text>
            </TouchableOpacity>
          }
        </View>
      )}

      {currentScreen === 'checkout' && <CheckoutScreen />}

      {currentScreen === 'admin' && (
        <View style={{ flex: 1 }}>
          <Header />
          <AdminDashboard />
        </View>
      )}

      {currentScreen === 'add_product' && <AddProductForm />}

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 20, backgroundColor: COLORS.white, borderBottomWidth: 1, borderColor: COLORS.border
  },
  logoText: { fontSize: 20, fontWeight: '900', color: COLORS.textDark },
  headerIcons: { flexDirection: 'row', alignItems: 'center' },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: '#eee', marginRight: 10 },
  roleText: { fontSize: 12, fontWeight: '600' },
  cartBtn: { position: 'relative' },
  badge: { position: 'absolute', top: -5, right: -5, backgroundColor: COLORS.danger, width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: 'white', fontSize: 10, fontWeight: 'bold' },

  // Product Card
  productCard: { backgroundColor: COLORS.white, borderRadius: 16, marginBottom: 15, flexDirection: 'row', padding: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
  productImg: { width: 100, height: 100, borderRadius: 10, backgroundColor: '#f0f0f0' },
  productContent: { flex: 1, marginLeft: 15, justifyContent: 'space-between' },
  productName: { fontWeight: '700', fontSize: 16, color: COLORS.textDark },
  productDesc: { fontSize: 12, color: COLORS.textLight },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceText: { fontWeight: 'bold', fontSize: 18, color: COLORS.primary },
  addBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  addBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 12 },

  // Admin
  adminHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20 },
  adminTitle: { fontSize: 22, fontWeight: 'bold' },
  addMiniBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.success, padding: 8, borderRadius: 8, backgroundColor: COLORS.primary },
  statGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  statCard: { width: '31%', padding: 10, backgroundColor: COLORS.white, borderRadius: 10, alignItems: 'center', elevation: 2 },
  statNum: { fontSize: 20, fontWeight: 'bold' },
  statLabel: { fontSize: 10, color: COLORS.textLight, marginTop: 4, textAlign: 'center' },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, marginTop: 10 },
  adminListItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, padding: 10, borderRadius: 8, marginBottom: 10 },
  thumb: { width: 40, height: 40, borderRadius: 4, backgroundColor: '#eee' },
  itemName: { fontWeight: '600' },
  itemSub: { fontSize: 12, color: COLORS.textLight },

  orderCard: { backgroundColor: COLORS.white, padding: 15, borderRadius: 10, marginBottom: 15 },
  orderId: { fontWeight: 'bold', fontSize: 14 },
  orderStatus: { color: COLORS.secondary, fontWeight: 'bold', fontSize: 12 },
  orderCustomer: { color: COLORS.textLight, fontSize: 12, marginBottom: 5 },
  orderItemText: { fontSize: 12, color: COLORS.textDark },
  orderTotal: { marginTop: 10, alignSelf: 'flex-end', fontWeight: 'bold', fontSize: 16 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 8 },

  // Forms
  formContainer: { flex: 1, padding: 20 },
  screenHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  screenTitle: { fontSize: 20, fontWeight: 'bold' },
  label: { fontWeight: '600', marginBottom: 5, marginTop: 10, color: COLORS.textDark },
  input: { backgroundColor: COLORS.white, borderRadius: 8, padding: 12, borderWidth: 1, borderColor: COLORS.border },
  primaryBtn: { backgroundColor: COLORS.primary, padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 20 },
  primaryBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },

  cartItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, padding: 15, borderRadius: 8, marginBottom: 10 },
});
