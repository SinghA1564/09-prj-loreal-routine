/* -------------------- DOM References -------------------- */
const categoryFilter = document.getElementById("categoryFilter");
const productsContainer = document.getElementById("productsContainer");
const chatForm = document.getElementById("chatForm");
const chatWindow = document.getElementById("chatWindow");
const userInput = document.getElementById("userInput");

const modal = document.getElementById("productModal");
const closeModalBtn = document.getElementById("closeModal");
const selectedProductsList = document.getElementById("selectedProductsList");
const generateRoutineBtn = document.getElementById("generateRoutine");

/* -------------------- Selected Products State -------------------- */
let selectedProducts = [];

/* -------------------- Placeholder -------------------- */
productsContainer.innerHTML = `
  <div class="placeholder-message">
    Select a category to view products
  </div>
`;

/* -------------------- Load Products -------------------- */
async function loadProducts() {
  const response = await fetch("products.json");
  const data = await response.json();
  return data.products;
}

/* -------------------- Display Products -------------------- */
function displayProducts(products) {
  productsContainer.innerHTML = products
    .map(
      (product) => `
    <div class="product-card" data-id="${product.id}">
      <img src="${product.image}" alt="${product.name}">
      <div class="product-info">
        <h3>${product.name}</h3>
        <p>${product.brand}</p>
      </div>
    </div>
  `
    )
    .join("");

  // Add click event to toggle selection and open modal
  document.querySelectorAll(".product-card").forEach((card) => {
    card.addEventListener("click", async () => {
      const productId = card.getAttribute("data-id");
      const products = await loadProducts(); // ensure latest
      const product = products.find((p) => p.id == productId);

      // Toggle selection
      toggleProductSelection(product);

      // Open modal
      openModal(product);
    });
  });

  // Apply selected styling to products already in the list
  updateProductsHighlight();
}

/* -------------------- Update Products Highlight -------------------- */
function updateProductsHighlight() {
  document.querySelectorAll(".product-card").forEach((card) => {
    const productId = card.getAttribute("data-id");
    const isSelected = selectedProducts.some((p) => p.id == productId);

    if (isSelected) {
      card.classList.add("selected");
    } else {
      card.classList.remove("selected");
    }
  });
}

/* -------------------- Modal Logic -------------------- */
function openModal(product) {
  document.getElementById("modalImage").src = product.image;
  document.getElementById("modalName").textContent = product.name;
  document.getElementById("modalBrand").textContent = product.brand;
  document.getElementById("modalDescription").textContent = product.description;

  modal.style.display = "flex";
}

/* -------------------- Manage Selected Products -------------------- */
function toggleProductSelection(product) {
  const index = selectedProducts.findIndex((p) => p.id === product.id);

  if (index > -1) {
    // Product already selected, remove it
    selectedProducts.splice(index, 1);
  } else {
    // Add product to selection
    selectedProducts.push(product);
  }

  updateSelectedProductsDisplay();
  updateProductsHighlight();
}

function updateSelectedProductsDisplay() {
  if (selectedProducts.length === 0) {
    selectedProductsList.innerHTML =
      '<p class="empty-message">No products selected yet</p>';
    return;
  }

  selectedProductsList.innerHTML = selectedProducts
    .map(
      (product) => `
    <div class="selected-product-item" data-id="${product.id}">
      <span class="product-name">${product.name} - ${product.brand}</span>
      <button class="remove-btn" data-id="${product.id}" aria-label="Remove ${product.name}">×</button>
    </div>
  `
    )
    .join("");

  // Add click events to remove buttons
  document.querySelectorAll(".remove-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const productId = btn.getAttribute("data-id");
      selectedProducts = selectedProducts.filter((p) => p.id != productId);
      updateSelectedProductsDisplay();
      updateProductsHighlight();
    });
  });
}

closeModalBtn.onclick = () => (modal.style.display = "none");
window.onclick = (event) => {
  if (event.target === modal) modal.style.display = "none";
};

/* -------------------- Category Filtering -------------------- */
categoryFilter.addEventListener("change", async (e) => {
  const products = await loadProducts();
  const selectedCategory = e.target.value;

  const filteredProducts = products.filter(
    (product) => product.category === selectedCategory
  );

  displayProducts(filteredProducts);
});

/* -------------------- Chat / Cloudflare Worker -------------------- */
chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const userMessage = userInput.value.trim();
  if (!userMessage) return;

  // Display user message
  const userMsgDiv = document.createElement("div");
  userMsgDiv.textContent = "You: " + userMessage;
  userMsgDiv.classList.add("user-message");
  chatWindow.appendChild(userMsgDiv);

  chatWindow.scrollTop = chatWindow.scrollHeight;

  // ======== PUT YOUR CLOUDFLARE WORKER LINK HERE ========
  const WORKER_URL = "https://loreal-proj8.imaryansingh11.workers.dev";

  // Build message with selected products context
  let messageContent = userMessage;
  if (selectedProducts.length > 0) {
    const productList = selectedProducts
      .map((p) => `${p.name} (${p.brand})`)
      .join(", ");
    messageContent += `\n\nSelected products: ${productList}`;
  }

  try {
    const response = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: messageContent }],
      }),
    });

    const data = await response.json();

    // Extract the bot reply from OpenAI API response format
    const botReply =
      data.choices?.[0]?.message?.content ||
      data.reply ||
      data.message ||
      data.response ||
      JSON.stringify(data);

    const botMsgDiv = document.createElement("div");
    botMsgDiv.textContent = "Bot: " + botReply;
    botMsgDiv.classList.add("bot-message");
    chatWindow.appendChild(botMsgDiv);

    chatWindow.scrollTop = chatWindow.scrollHeight; // auto scroll
  } catch (err) {
    console.error(err);
    const errorDiv = document.createElement("div");
    errorDiv.textContent = "Bot: Sorry, something went wrong!";
    errorDiv.classList.add("bot-message", "error");
    chatWindow.appendChild(errorDiv);
  }

  userInput.value = "";
});

/* -------------------- Generate Routine Button -------------------- */
generateRoutineBtn.addEventListener("click", async (e) => {
  e.preventDefault();

  if (selectedProducts.length === 0) {
    alert("Please select at least one product before generating a routine.");
    return;
  }

  // Build the routine request message
  const productList = selectedProducts
    .map((p) => `${p.name} (${p.brand})`)
    .join(", ");

  const routineMessage = `Create a skincare routine using these products: ${productList}. Please provide a detailed step-by-step routine with morning and evening steps.`;

  // Display user message
  const userMsgDiv = document.createElement("div");
  userMsgDiv.textContent = "You: " + routineMessage;
  userMsgDiv.classList.add("user-message");
  chatWindow.appendChild(userMsgDiv);

  chatWindow.scrollTop = chatWindow.scrollHeight;

  // ======== PUT YOUR CLOUDFLARE WORKER LINK HERE ========
  const WORKER_URL = "https://loreal-proj8.imaryansingh11.workers.dev";

  try {
    const response = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: routineMessage }],
      }),
    });

    const data = await response.json();

    // Extract the bot reply from OpenAI API response format
    const botReply =
      data.choices?.[0]?.message?.content ||
      data.reply ||
      data.message ||
      data.response ||
      JSON.stringify(data);

    const botMsgDiv = document.createElement("div");
    botMsgDiv.textContent = "Bot: " + botReply;
    botMsgDiv.classList.add("bot-message");
    chatWindow.appendChild(botMsgDiv);

    chatWindow.scrollTop = chatWindow.scrollHeight; // auto scroll
  } catch (err) {
    console.error(err);
    const errorDiv = document.createElement("div");
    errorDiv.textContent = "Bot: Sorry, something went wrong!";
    errorDiv.classList.add("bot-message", "error");
    chatWindow.appendChild(errorDiv);
  }
});
