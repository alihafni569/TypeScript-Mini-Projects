interface Product {
  id: number;
  name: string;
  price: number;
  description: string;
}

interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

function requireElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element: #${id}`);
  return element;
}

function openShopDatabase(): IDBOpenDBRequest {
  const openRequest = indexedDB.open("ShopDB", 1);

  // ✅ Runs ONLY on first creation or when version number changes
  openRequest.onupgradeneeded = function () {
    // ✅ The database instance being created/upgraded
    const dbInstance = openRequest.result;

    // ✅ Create products store (keyPath "id" means id is primary key)
    const store = dbInstance.createObjectStore("products", { keyPath: "id" });

    // ✅ Create cart store (keyPath "id" where id = product id)
    dbInstance.createObjectStore("cart", { keyPath: "id" });

    // ✅ Seed initial products (only once on first run)
    const seedProducts: Product[] = [
      {
        id: 1,
        name: "JavaScript Basics Course",
        price: 49,
        description: "Perfect for beginners starting JS.",
      },
      {
        id: 2,
        name: "Advanced JS Patterns",
        price: 79,
        description: "Deep dive into patterns and architecture.",
      },
      {
        id: 3,
        name: "DOM Mastery Workshop",
        price: 39,
        description: "DOM, events, and interactive UIs.",
      },
      {
        id: 4,
        name: "Async & Promises Lab",
        price: 59,
        description: "Master async, promises, and async/await.",
      },
      {
        id: 5,
        name: "IndexedDB Hands-On",
        price: 29,
        description: "Offline storage & IndexedDB in practice.",
      },
      {
        id: 6,
        name: "Fullstack JS Bundle",
        price: 129,
        description: "Front-end + Node.js + APIs bundle.",
      },
    ];

    // ✅ Insert each seeded product into IndexedDB
    seedProducts.forEach((product) => {
      store.add(product);
    });
  };
  return openRequest;
}
