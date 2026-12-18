{
  /* =========================================================
     ✅ Code Overview (TypeScript Part)
     ---------------------------------------------------------
     ✅ Goal:
        - Open existing IndexedDB database (ShopDB)
        - Read all items from "cart" store
        - Render basket rows in a table
        - Compute total amount
        - Provide clear + confirm + back navigation

     ✅ Important Rule:
        - DB name + version must match the shop page:
          "ShopDB" and version 1 ✅
     ========================================================= */

  /* =========================================================
     ✅ 1) GLOBALS + DOM CACHING
     ========================================================= */

  // ✅ IndexedDB database reference (set after opening)
  let db: IDBDatabase | null = null;

  // ✅ Cache DOM references once
  const basketBody = requireElement("basketBody");
  const emptyMsg = requireElement("emptyMsg");
  const totalAmount = requireElement("totalAmount");
  const statusDot = requireElement("statusDot");
  const statusText = requireElement("statusText");

  /* =========================================================
     ✅ 2) STATUS HELPERS (dot + message)
     ========================================================= */

  // ✅ Show OK status (green dot)
  function setStatusOk(msg: string): void {
    statusDot.classList.remove("dot-wait");
    statusDot.classList.add("dot-ok");
    statusText.textContent = msg;
  }

  // ✅ Show waiting/busy status (yellow dot)
  function setStatusWait(msg: string): void {
    statusDot.classList.remove("dot-ok");
    statusDot.classList.add("dot-wait");
    statusText.textContent = msg;
  }

  /* =========================================================
     ✅ 3) OPEN EXISTING DATABASE (ShopDB)
     ---------------------------------------------------------
     - Must match the shop page:
       Name: "ShopDB"
       Version: 1
     ========================================================= */

  setStatusWait("Opening database...");

  // ✅ Open database (same as shop)
  const request = openShopDatabase();

  // ✅ When DB opens successfully
  request.onsuccess = function () {
    db = request.result; // save db reference
    setStatusOk("Database opened.");
    loadCart(); // now we can read cart items
  };

  // ✅ When open fails
  request.onerror = function () {
    setStatusWait("Error opening DB.");
    console.error("DB error");
  };

  /* =========================================================
     ✅ 4) LOAD BASKET FROM "cart" STORE
     ---------------------------------------------------------
     - Read all cart items
     - Build table rows
     - Calculate total
     ========================================================= */

  function loadCart() {
    if (!db) return;
    // ✅ Clear old UI before re-render
    basketBody.innerHTML = "";
    emptyMsg.textContent = "Loading basket...";

    // ✅ readonly transaction to read cart
    const tx = db.transaction("cart", "readonly");
    const store = tx.objectStore("cart");

    // ✅ getAll returns all cart items
    const req = store.getAll();

    req.onsuccess = function () {
      const items: CartItem[] = req.result;

      // ✅ If basket is empty
      if (!items || items.length === 0) {
        emptyMsg.textContent = "Basket is empty.";
        totalAmount.textContent = "$0.00";
        return;
      }

      // ✅ Hide empty message
      emptyMsg.textContent = "";

      let total = 0;

      // ✅ Build one table row per item
      items.forEach((item) => {
        const tr = document.createElement("tr");

        // ✅ row columns:
        // product name | qty | unit price | item total
        tr.innerHTML = `
          <td>${item.name}</td>
          <td>${item.quantity}</td>
          <td>$${item.price.toFixed(2)}</td>
          <td>$${(item.price * item.quantity).toFixed(2)}</td>
        `;

        // ✅ accumulate total
        total += item.price * item.quantity;

        // ✅ append row to table body
        basketBody.appendChild(tr);
      });

      // ✅ update total amount UI
      totalAmount.textContent = "$" + total.toFixed(2);
    };
  }

  /* =========================================================
     ✅ 5) CLEAR BASKET (cartStore.clear)
     ========================================================= */

  function clearBasket() {
    if (!db) return;
    if (!confirm("Clear entire basket?")) return;

    // ✅ readwrite transaction because we will delete data
    const tx = db.transaction("cart", "readwrite");
    const store = tx.objectStore("cart");

    // ✅ clear all rows in the cart store
    store.clear();
    tx.oncomplete = () => {
      emptyMsg.textContent = "Basket is empty.";
      basketBody.innerHTML = "";
      totalAmount.textContent = "$0.00";
      setStatusOk("Basket cleared.");
    };
  }

  /* =========================================================
     ✅ 6) CONFIRM ORDER (DEMO ONLY)
     ========================================================= */

  function confirmOrder() {
    // ✅ In real systems:
    // - you would send items to a backend (API)
    // - store order in DB
    // - handle payment flow
    alert("Demo only: Order confirmed!");
  }

  /* =========================================================
     ✅ 7) NAVIGATION
     ========================================================= */

  function goBack() {
    // ✅ Return to shop page
    window.location.href = "shop.html";
  }

  Object.assign(window, { clearBasket, confirmOrder, goBack });
}
