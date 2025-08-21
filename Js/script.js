let products = [];
let allProducts = [];
const filterState = {
    category: "All",
    inStock: "all",
    dynamic: {}
};

// DOM Elements
const productList = document.getElementById("productList");
const dynamicFiltersContainer = document.getElementById("dynamicFilters");
const clearFiltersBtn = document.getElementById("clearFilters");
const detailModal = document.getElementById("detail-modal");
const detailBox = document.getElementById("detail-box");
const closeModalBtn = document.querySelector(".close-btn");

// Filter options data
const filterOptions = {
    Electronics: {
        type: ["Phone", "TV", "Laptop", "Smartwatch", "Headphones"],
        brand: ["Apple", "Xiaomi", "Samsung", "Sony", "Acer", "Asus", "Huawei"]
    },
    Clothes: {
        type: ["Jeans", "T-Shirt", "Sweater", "Shirt", "Pants"],
        brand: ["Puma", "Levi's", "Zara", "BOSS", "Nike"]
    },
    Shoes: {
        brand: ["Adidas", "Nike", "Puma"]
    }
};

// Initialize the application
function init() {
    fetch("products.json")
        .then(res => res.json())
        .then(data => {
            allProducts = data;
            products = [...allProducts];
            renderProducts(products);
            setupGlobalListeners();
        });
}

// Setup static and global event listeners
function setupGlobalListeners() {
    clearFiltersBtn.addEventListener("click", resetFilters);
    closeModalBtn.addEventListener("click", () => detailModal.style.display = "none");
    window.addEventListener("click", (e) => {
        if (e.target === detailModal) detailModal.style.display = "none";
    });

    document.querySelectorAll(".dropdown-trigger").forEach(trigger => {
        trigger.addEventListener("click", handleDropdownClick);
    });

    document.querySelectorAll(".dropdown-item").forEach(item => {
        item.addEventListener("click", handleDropdownItemClick);
    });
}

// Render products to the DOM
// Render products to the DOM
function renderProducts(list) {
    productList.innerHTML = "";
    if (list.length === 0) {
        productList.innerHTML = '<p class="no-products">No products found.</p>';
        return;
    }
    list.forEach(p => {
        const card = document.createElement("div");
        card.className = `card ${!p.inStock ? 'out-of-stock' : ''}`;
        card.innerHTML = `
            <div class="card-image-container">
                <img src="${p.image}" alt="${p.title}">
                ${!p.inStock ? '<div class="out-of-stock-overlay">Out of Stock</div>' : ''}
            </div>
            <div class="card-body">
                <h3>${p.title}</h3>
                <p><b>${p.price} ₼</b></p>
                <div class="card-buttons">
                    <button class="detail-btn">Details</button>
                    <button class="delete-btn">Delete</button>
                </div>
            </div>
        `;

        card.querySelector(".detail-btn").addEventListener("click", () => showDetail(p.id));
        card.querySelector(".delete-btn").addEventListener("click", () => deleteProduct(p.id));
        productList.appendChild(card);
    });
}

// Show detail modal
function showDetail(id) {
    const p = allProducts.find(item => item.id === id);
    if (!p) return;

    detailBox.innerHTML = `
        <div class="modal-header">
            <h2>${p.title}</h2>
        </div>
        <div class="modal-body">
            <div class="modal-image-container">
                <img src="${p.image}" alt="${p.title}">
            </div>
            <div class="modal-details">
                <p><b>Category:</b> ${p.category}</p>
                <p><b>Price:</b> ${p.price} ₼</p>
                ${p.type ? `<p><b>Type:</b> ${p.type}</p>` : ''}
                ${p.brand ? `<p><b>Brand:</b> ${p.brand}</p>` : ''}
                ${p.color ? `<p><b>Color:</b> ${p.color}</p>` : ''}
                ${p.size ? `<p><b>Size:</b> ${p.size}</p>` : ''}
                <p><b>Availability:</b> ${p.inStock ? 'In Stock' : 'Out of Stock'}</p>
                <div class="modal-description">
                    <p>${p.description}</p>
                </div>
            </div>
        </div>
    `;
    detailModal.style.display = "flex";
}

// Delete product
function deleteProduct(id) {
    allProducts = allProducts.filter(p => p.id !== id);
    applyFilters();
    detailModal.style.display = "none";
}

// Generate dynamic filter fields
function generateDynamicFilters() {
    const category = filterState.category;
    dynamicFiltersContainer.innerHTML = "";

    if (category === "All") {
        return applyFilters();
    }

    const currentOptions = filterOptions[category];
    let html = "";
    const existingDynamicFilters = {};
    allProducts.filter(p => p.category === category).forEach(p => {
        for (const key in p) {
            if (currentOptions && currentOptions[key]) {
                if (!existingDynamicFilters[key]) {
                    existingDynamicFilters[key] = new Set();
                }
                if (p[key]) {
                    existingDynamicFilters[key].add(p[key]);
                }
            }
        }
    });

    for (const filterKey in currentOptions) {
        const label = filterKey.charAt(0).toUpperCase() + filterKey.slice(1);
        const options = [...new Set(allProducts.filter(p => p.category === category && p[filterKey]).map(p => p[filterKey]))].sort();
        if (options.length > 0) {
            html += createCustomDropdown(`filter${label}`, label, options);
        }
    }

    if (category === "Electronics" || category === "Shoes") {
        html += `
            <div class="filter-group">
                <label>Price Range</label>
                <div class="price-inputs">
                    <input type="number" id="minPrice" placeholder="Min" value="${filterState.dynamic.minPrice || ''}">
                    <input type="number" id="maxPrice" placeholder="Max" value="${filterState.dynamic.maxPrice || ''}">
                </div>
            </div>
        `;
    }

    dynamicFiltersContainer.innerHTML = html;
    setupDynamicListeners();
}

// Helper to create a custom dropdown HTML string
function createCustomDropdown(id, label, options) {
    const selectedValue = filterState.dynamic[id] || "";
    return `
        <div class="filter-group custom-dropdown-container">
            <label>${label}</label>
            <div class="dropdown-trigger" data-filter-id="${id}">
                <span>${selectedValue || "All"}</span>
                <div class="arrow-icon"></div>
            </div>
            <div class="dropdown-menu">
                <div class="dropdown-item ${!selectedValue ? 'selected' : ''}" data-value="">All</div>
                ${options.map(opt => `<div class="dropdown-item ${selectedValue === opt ? 'selected' : ''}" data-value="${opt}">${opt}</div>`).join('')}
            </div>
        </div>
    `;
}

// Setup listeners for dynamically created elements
function setupDynamicListeners() {
    dynamicFiltersContainer.querySelectorAll(".dropdown-trigger").forEach(trigger => {
        trigger.addEventListener("click", handleDropdownClick);
    });
    dynamicFiltersContainer.querySelectorAll(".dropdown-item").forEach(item => {
        item.addEventListener("click", handleDropdownItemClick);
    });
    const minPriceInput = document.getElementById("minPrice");
    const maxPriceInput = document.getElementById("maxPrice");
    if (minPriceInput) {
        minPriceInput.addEventListener("input", handlePriceInput);
    }
    if (maxPriceInput) {
        maxPriceInput.addEventListener("input", handlePriceInput);
    }
}

// Handle price range input changes
function handlePriceInput(e) {
    const inputId = e.target.id;
    filterState.dynamic[inputId] = e.target.value;
    applyFilters();
}

// Handle dropdown trigger click
function handleDropdownClick() {
    const container = this.closest(".custom-dropdown-container");
    const menu = container.querySelector(".dropdown-menu");
    const isActive = this.classList.contains("active");

    // Close all other dropdowns
    document.querySelectorAll(".dropdown-menu").forEach(m => m.style.display = "none");
    document.querySelectorAll(".dropdown-trigger").forEach(t => t.classList.remove("active"));

    if (!isActive) {
        menu.style.display = "block";
        this.classList.add("active");
    }
}

// Handle dropdown item click
function handleDropdownItemClick() {
    const container = this.closest(".custom-dropdown-container");
    const triggerSpan = container.querySelector(".dropdown-trigger span");
    const value = this.dataset.value;
    const filterId = container.querySelector(".dropdown-trigger").dataset.filterId;

    // Update filter state
    if (filterId === "filterCategory") {
        filterState.category = value || "All";
        filterState.dynamic = {}; // Clear dynamic filters when category changes
        generateDynamicFilters();
    } else if (filterId === "inStockFilter") {
        filterState.inStock = value;
    } else {
        filterState.dynamic[filterId] = value;
    }

    // Update trigger text and selected class
    triggerSpan.textContent = value || "All";
    container.querySelectorAll(".dropdown-item").forEach(i => i.classList.remove("selected"));
    this.classList.add("selected");

    // Close dropdown
    this.closest(".dropdown-menu").style.display = "none";
    container.querySelector(".dropdown-trigger").classList.remove("active");

    applyFilters();
}

// Apply all current filters
function applyFilters() {
    let filtered = [...allProducts];

    // Filter by static filters
    if (filterState.category !== "All") {
        filtered = filtered.filter(p => p.category === filterState.category);
    }
    if (filterState.inStock === "inStock") {
        filtered = filtered.filter(p => p.inStock);
    }

    // Filter by dynamic filters
    for (const key in filterState.dynamic) {
        const value = filterState.dynamic[key];
        if (value) {
            if (key === "minPrice") {
                filtered = filtered.filter(p => p.price >= parseFloat(value));
            } else if (key === "maxPrice") {
                filtered = filtered.filter(p => p.price <= parseFloat(value));
            } else {
                const property = key.replace('filter', '').toLowerCase();
                filtered = filtered.filter(p => p[property] === value);
            }
        }
    }

    products = filtered;
    renderProducts(filtered);
}

// Reset all filters
function resetFilters() {
    filterState.category = "All";
    filterState.inStock = "all";
    filterState.dynamic = {};

    // Reset UI for static filters
    document.querySelector(".dropdown-trigger[data-filter-id='filterCategory'] span").textContent = "All";
    document.querySelector(".dropdown-trigger[data-filter-id='inStockFilter'] span").textContent = "All";
    document.querySelectorAll(".dropdown-item.selected").forEach(item => item.classList.remove("selected"));
    document.querySelector(".dropdown-item[data-value='']").classList.add("selected");
    document.querySelector(".dropdown-item[data-value='all']").classList.add("selected");

    dynamicFiltersContainer.innerHTML = "";

    products = [...allProducts];
    renderProducts(products);
}

// Start the application
init();