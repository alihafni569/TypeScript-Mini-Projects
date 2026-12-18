{
  /* =========================================================
     ✅ Code Overview (TypeScript Part)
     ---------------------------------------------------------
     ✅ Goal:
        - Create / open IndexedDB database "ShopDB"
        - Store products in "products" store
        - Store basket items in "cart" store
        - Render products and cart from IndexedDB
        - Allow user to:
          1️⃣ Add to cart
          2️⃣ Increase / Decrease quantity
          3️⃣ Remove item
          4️⃣ Clear basket
          5️⃣ Checkout navigation

     ✅ Important Note:
        - IndexedDB works with transactions + requests (event-based).
        - We must use onsuccess/onerror to know when reads/writes finish.
     ========================================================= */

  /* =========================================================
     ✅ 1) GLOBALS + DOM CACHING
     ========================================================= */

  // ✅ Global DB reference (will hold IDBDatabase instance after open)
  let db: IDBDatabase | null = null;

  // ✅ Cache DOM elements for faster access (avoid repeated getElementById)
  const productsGrid = requireElement("productsGrid");
  const cartItems = requireElement("cartItems");
  const cartEmpty = requireElement("cartEmpty");
  const cartTotal = requireElement("cartTotal");
  const statusDot = requireElement("statusDot");
  const statusText = requireElement("statusText");

  /* =========================================================
     ✅ 2) STATUS HELPERS (UI feedback)
     ========================================================= */

  // ✅ Show "OK" status (green dot)
  function setStatusOk(message: string): void {
    statusDot.classList.remove("dot-wait"); // remove yellow
    statusDot.classList.add("dot-ok"); // add green
    statusText.textContent = message; // set message text
  }

  // ✅ Show "Waiting/Busy" status (yellow dot)
  function setStatusWait(message: string): void {
    statusDot.classList.remove("dot-ok"); // remove green
    statusDot.classList.add("dot-wait"); // add yellow
    statusText.textContent = message; // set message text
  }

  /* =========================================================
     ✅ 3) OPEN (OR CREATE) IndexedDB DATABASE
     ---------------------------------------------------------
     - DB Name   : "ShopDB"
     - Version   : 1
     - Stores    : "products", "cart"
     ========================================================= */

  setStatusWait("Opening database...");

  // ✅ Open database (creates it if it doesn't exist)
  const openRequest = openShopDatabase();

  // ✅ Runs when DB is opened successfully
  openRequest.onsuccess = function () {
    db = openRequest.result; // save db globally
    setStatusOk("Database opened.");

    // ✅ On startup: render products and cart
    loadProducts();
    renderCart();
  };

  // ✅ Runs when opening fails
  openRequest.onerror = function () {
    console.error("Error opening ShopDB:", openRequest.error);
    setStatusWait("Error opening DB.");
  };

  /* =========================================================
     ✅ 4) LOAD & RENDER PRODUCTS
     ---------------------------------------------------------
     - Read all products from "products" store
     - Create a card in the UI for each one
     ========================================================= */

  function loadProducts() {
    if (!db) return;
    // ✅ clear grid before rendering again
    productsGrid.innerHTML = "";

    // ✅ readonly transaction (no writing)
    const tx = db.transaction("products", "readonly");
    const store = tx.objectStore("products");

    // ✅ getAll returns all products in store
    const request = store.getAll();

    request.onsuccess = function () {
      const products: Product[] = request.result;

      // ✅ if empty store, show message
      if (!products || products.length === 0) {
        productsGrid.innerHTML =
          "<p style='color:#9ca3af;font-size:0.9rem;'>No products found.</p>";
        return;
      }

      // ✅ create card for each product
      products.forEach((product) => {
        const card = document.createElement("div");
        card.className = "product-card";

        card.innerHTML = `
          <div class="product-name">${product.name}</div>
          <div class="product-desc">${product.description}</div>
          <div class="product-footer">
            <div class="product-price">$${product.price.toFixed(2)}</div>
            <button onclick="addToCart(${
              product.id
            })">Add to Basket</button>
          </div>
        `;

        productsGrid.appendChild(card);
      });
    };

    request.onerror = function () {
      console.error("Error loading products.");
    };
  }

  /* =========================================================
     ✅ 5) CART OPERATIONS (Add / Increase / Decrease / Remove)
     ========================================================= */

  // ✅ Add product to cart, or increase quantity if it already exists
  function addToCart(productId: number): void {
    if (!db) return;
    setStatusWait("Updating basket...");

    // ✅ readwrite transaction (we will update cart)
    // We need both stores:
    // - products: to read product info
    // - cart: to add/update basket entry
    const tx = db.transaction(["products", "cart"], "readwrite");
    const productsStore = tx.objectStore("products");
    const cartStore = tx.objectStore("cart");

    // ✅ Step 1: read product from products store
    const productRequest = productsStore.get(productId);

    productRequest.onsuccess = function () {
      const product: Product | undefined = productRequest.result;

      if (!product) {
        console.error("Product not found:", productId);
        setStatusWait("Product not found.");
        return;
      }

      // ✅ Step 2: check if the product is already in cart
      const cartItemRequest = cartStore.get(productId);

      cartItemRequest.onsuccess = function () {
        const existing: CartItem | undefined = cartItemRequest.result;

        if (existing) {
          // ✅ already in cart → increment quantity
          existing.quantity += 1;
          cartStore.put(existing); // put() updates existing row
        } else {
          // ✅ not in cart → create new cart item
          cartStore.add({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: 1,
          });
        }
      };
    };

    // ✅ When whole transaction completes, we refresh the cart UI
    tx.oncomplete = function () {
      renderCart();
      setStatusOk("Basket updated.");
    };

    tx.onerror = function () {
      console.error("Error adding to cart.");
      setStatusWait("Error updating basket.");
    };
  }

  // ✅ Increase quantity for a cart item
  function increaseQty(productId: number): void {
    if (!db) return;
    const tx = db.transaction("cart", "readwrite");
    const cartStore = tx.objectStore("cart");

    const req = cartStore.get(productId);

    req.onsuccess = function () {
      const item: CartItem | undefined = req.result;
      if (!item) return;

      item.quantity += 1;
      cartStore.put(item); // update
    };

    tx.oncomplete = function () {
      renderCart(); // refresh UI
    };
  }

  // ✅ Decrease quantity for a cart item (delete if quantity reaches 0)
  function decreaseQty(productId: number): void {
    if (!db) return;
    const tx = db.transaction("cart", "readwrite");
    const cartStore = tx.objectStore("cart");

    const req = cartStore.get(productId);

    req.onsuccess = function () {
      const item: CartItem | undefined = req.result;
      if (!item) return;

      // ✅ if quantity would become 0 → remove row
      if (item.quantity <= 1) {
        cartStore.delete(productId);
      } else {
        item.quantity -= 1;
        cartStore.put(item);
      }
    };

    tx.oncomplete = function () {
      renderCart();
    };
  }

  // ✅ Remove item completely
  function removeFromCart(productId: number): void {
    if (!db) return;
    const tx = db.transaction("cart", "readwrite");
    const cartStore = tx.objectStore("cart");

    cartStore.delete(productId);

    tx.oncomplete = function () {
      renderCart();
    };
  }

  // ✅ Clear entire cart store
  function clearCart() {
    if (!db) return;
    if (!confirm("Clear entire basket?")) return;

    const tx = db.transaction("cart", "readwrite");
    const cartStore = tx.objectStore("cart");

    cartStore.clear();

    tx.oncomplete = function () {
      renderCart();
      setStatusOk("Basket cleared.");
    };
  }

  /* =========================================================
     ✅ 6) RENDER CART (Read from IndexedDB + Build UI)
     ---------------------------------------------------------
     - Reads all items from "cart" store
     - Builds HTML rows
     - Calculates total = Σ(price × quantity)
     ========================================================= */

  function renderCart() {
    if (!db) return;


    const tx = db.transaction("cart", "readonly");
    const cartStore = tx.objectStore("cart");
    const req = cartStore.getAll();

    req.onsuccess = function () {
      cartItems.replaceChildren();
      const items: CartItem[] = req.result;

      // ✅ empty cart
      if (!items || items.length === 0) {
        cartEmpty.style.display = "block";
        cartEmpty.textContent = "Your basket is empty.";
        cartTotal.textContent = "$0.00";
        return;
      }

      // ✅ cart has items
      cartEmpty.style.display = "none";

      let total = 0;

      items.forEach((item) => {
        // ✅ calculate item total and add to cart total
        const itemTotal = item.price * item.quantity;
        total += itemTotal;

        // ✅ build row element
        const row = document.createElement("div");
        row.className = "cart-item";

        row.innerHTML = `
          <div class="cart-item-main">
            <div class="cart-item-name">${item.name}</div>
            <div class="cart-item-price">
              $${item.price.toFixed(2)} × ${
          item.quantity
        } = $${itemTotal.toFixed(2)}
            </div>
            <span class="remove-link" onclick="removeFromCart(${item.id})">
              Remove
            </span>
          </div>

          <div class="cart-item-controls">
            <button class="small-btn" onclick="decreaseQty(${
              item.id
            })">−</button>
            <span class="qty-display">${item.quantity}</span>
            <button class="small-btn" onclick="increaseQty(${
              item.id
            })">+</button>
          </div>
        `;

        cartItems.appendChild(row);
      });

      // ✅ update total
      cartTotal.textContent = "$" + total.toFixed(2);
    };

    req.onerror = function () {
      console.error("Error reading cart.");
    };
  }

  /* =========================================================
     ✅ 7) CHECKOUT NAVIGATION
     ========================================================= */

  function goToCheckout() {
    // ✅ navigate to checkout page (must exist in same folder)
    window.location.href = "checkout.html";
  }

  Object.assign(window, { addToCart, increaseQty, decreaseQty, removeFromCart, clearCart, goToCheckout });
}
