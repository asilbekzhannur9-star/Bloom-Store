
const flowersList = document.getElementById("flowersList");
const flowerForm = document.getElementById("flowerForm");

const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");

const formMessage = document.getElementById("formMessage");
const submitBtn = document.getElementById("submitBtn");
const cancelEdit = document.getElementById("cancelEdit");

let flowers = [];


// =====================================
// 1. ГҮЛДЕРДІ СЕРВЕРДЕН АЛУ
// =====================================

async function loadFlowers() {
    try {
        const response = await fetch("/api/flowers");

        if (!response.ok) {
            throw new Error("Гүлдерді жүктеу қатесі");
        }

        flowers = await response.json();
        displayFlowers(flowers);

    } catch (error) {
        flowersList.innerHTML =
            "<p>Сервермен байланыс орнатылмады.</p>";

        console.error(error);
    }
}


// =====================================
// 2. ГҮЛДЕРДІ ЭКРАНҒА ШЫҒАРУ
// =====================================

function displayFlowers(data) {
    flowersList.innerHTML = "";

    if (data.length === 0) {
        flowersList.innerHTML =
            "<p>Әзірге гүлдер жоқ. Жаңа гүл қосыңыз.</p>";
        return;
    }

    data.forEach(flower => {

        const card = document.createElement("div");
        card.className = "flower-card";

        const image = document.createElement("img");

        image.src = flower.image ||
            "https://placehold.co/600x400/f8e8ed/9b6073?text=Bloom+Store";

        image.alt = flower.name;

        image.onerror = () => {
            image.src =
                "https://placehold.co/600x400/f8e8ed/9b6073?text=Flower";
        };

        const info = document.createElement("div");
        info.className = "flower-info";

        const name = document.createElement("h3");
        name.textContent = flower.name;

        const category = document.createElement("p");
        category.textContent =
            "Санат: " + (flower.category || "Басқа");

        const description = document.createElement("p");
        description.textContent = flower.description || "";

        const price = document.createElement("div");
        price.className = "price";

        price.textContent =
            Number(flower.price).toLocaleString("kk-KZ") + " ₸";

        const actions = document.createElement("div");
        actions.className = "card-actions";

        const editButton = document.createElement("button");
        editButton.textContent = "Өзгерту";

        editButton.addEventListener("click", () => {
            editFlower(flower);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Өшіру";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", () => {
            deleteFlower(flower.id);
        });

        
const orderButton = document.createElement("button");
orderButton.textContent = "Тапсырыс беру";
orderButton.className = "order-btn";

orderButton.addEventListener("click", () => {
    orderFlower(flower.id);
});

actions.append(orderButton, editButton, deleteButton);


        info.append(name, category, description, price, actions);

        card.append(image, info);

        flowersList.appendChild(card);
    });
}


// =====================================
// 3. ЖАҢА ГҮЛ ҚОСУ ЖӘНЕ ӨЗГЕРТУ
// =====================================

flowerForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
        formMessage.textContent =
            "Алдымен жүйеге кіріңіз!";
        return;
    }

    const id = document.getElementById("flowerId").value;

    const flower = {
        name: document.getElementById("flowerName").value.trim(),
        category: document.getElementById("flowerCategory").value,
        price: Number(document.getElementById("flowerPrice").value),
        image: document.getElementById("flowerImage").value.trim(),
        description: document.getElementById("flowerDescription").value.trim()
    };

    try {

        const url = id
            ? `/api/flowers/${id}`
            : "/api/flowers";

        const method = id ? "PUT" : "POST";

        const response = await fetch(url, {

            method: method,

            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },

            body: JSON.stringify(flower)

        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Қате орын алды");
        }

        formMessage.textContent = id
            ? "Гүл ақпараты өзгертілді!"
            : "Жаңа гүл сәтті қосылды!";

        flowerForm.reset();

        document.getElementById("flowerId").value = "";

        submitBtn.textContent = "Гүлді қосу";

        cancelEdit.hidden = true;

        loadFlowers();

    } catch (error) {

        formMessage.textContent = error.message;

    }

});


// =====================================
// 4. ГҮЛДІ ӨЗГЕРТУ ФОРМАСЫНА ШЫҒАРУ
// =====================================

function editFlower(flower) {

    document.getElementById("flowerId").value = flower.id;

    document.getElementById("flowerName").value = flower.name;

    document.getElementById("flowerCategory").value =
        flower.category || "";

    document.getElementById("flowerPrice").value = flower.price;

    document.getElementById("flowerImage").value =
        flower.image || "";

    document.getElementById("flowerDescription").value =
        flower.description || "";

    submitBtn.textContent = "Өзгерісті сақтау";

    cancelEdit.hidden = false;

    document.getElementById("admin").scrollIntoView({
        behavior: "smooth"
    });

}


// =====================================
// 5. ГҮЛДІ ӨШІРУ
// =====================================

async function deleteFlower(id) {

    const confirmed = confirm(
        "Бұл гүлді өшіргіңіз келе ме?"
    );

    if (!confirmed) return;

    const token = localStorage.getItem("token");

    if (!token) {
        alert("Алдымен жүйеге кіріңіз!");
        return;
    }

    try {

        const response = await fetch(`/api/flowers/${id}`, {

            method: "DELETE",

            headers: {
                "Authorization": "Bearer " + token
            }

        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Өшіру қатесі");
        }

        alert("Гүл сәтті өшірілді!");

        loadFlowers();

    } catch (error) {

        alert(error.message);

    }

}


// =====================================
// 6. ІЗДЕУ
// =====================================

searchInput.addEventListener("input", filterFlowers);


// =====================================
// 7. САНАТ БОЙЫНША СҮЗУ
// =====================================

categoryFilter.addEventListener("change", filterFlowers);


function filterFlowers() {

    const search = searchInput.value.toLowerCase();

    const category = categoryFilter.value;

    const filtered = flowers.filter(flower => {

        const matchesName =
            flower.name.toLowerCase().includes(search);

        const matchesCategory =
            category === "" || flower.category === category;

        return matchesName && matchesCategory;

    });

    displayFlowers(filtered);

}


// =====================================
// 8. ӨЗГЕРТУДЕН БАС ТАРТУ
// =====================================

cancelEdit.addEventListener("click", () => {

    flowerForm.reset();

    document.getElementById("flowerId").value = "";

    submitBtn.textContent = "Гүлді қосу";

    cancelEdit.hidden = true;

    formMessage.textContent = "";

});


// =====================================
// 9. ТІРКЕЛУ
// =====================================

document.getElementById("registerForm")
.addEventListener("submit", async (event) => {

    event.preventDefault();

    const name =
        document.getElementById("registerName").value;

    const email =
        document.getElementById("registerEmail").value;

    const password =
        document.getElementById("registerPassword").value;

    const message =
        document.getElementById("registerMessage");

    try {

        const response = await fetch("/api/register", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                name,
                email,
                password
            })

        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Тіркелу қатесі");
        }

        message.textContent =
            "Тіркелу сәтті аяқталды! Енді жүйеге кіріңіз.";

        document.getElementById("registerForm").reset();

    } catch (error) {

        message.textContent = error.message;

    }

});


// =====================================
// 10. ЖҮЙЕГЕ КІРУ
// =====================================

document.getElementById("loginForm")
.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email =
        document.getElementById("loginEmail").value;

    const password =
        document.getElementById("loginPassword").value;

    const message =
        document.getElementById("loginMessage");

    try {

        const response = await fetch("/api/login", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                email,
                password
            })

        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Кіру қатесі");
        }

        localStorage.setItem("token", result.token);

        localStorage.setItem(
            "user",
            JSON.stringify(result.user)
        );

        message.textContent =
            "Жүйеге сәтті кірдіңіз!";

        updateUserPanel();
        loadOrders();

        document.getElementById("loginForm").reset();

    } catch (error) {

        message.textContent = error.message;

    }

});


// =====================================
// 11. ҚОЛДАНУШЫ АҚПАРАТЫН КӨРСЕТУ
// =====================================

function updateUserPanel() {

    const userData = localStorage.getItem("user");

    const panel = document.getElementById("userPanel");

    const loginForm = document.getElementById("loginForm");

    if (userData) {

        const user = JSON.parse(userData);

        document.getElementById("welcomeUser").textContent =
            "Қош келдіңіз, " + user.name + "!";

        panel.hidden = false;

        loginForm.hidden = true;

    } else {

        panel.hidden = true;

        loginForm.hidden = false;

    }

}


// =====================================
// 12. ЖҮЙЕДЕН ШЫҒУ
// =====================================

document.getElementById("logoutBtn")
.addEventListener("click", () => {

    localStorage.removeItem("token");

    localStorage.removeItem("user");

    updateUserPanel();
    loadOrders();

    document.getElementById("loginMessage").textContent =
        "Жүйеден шықтыңыз!";

});


// =====================================
// 13. САЙТ АШЫЛҒАНДА ФУНКЦИЯЛАРДЫ ІСКЕ ҚОСУ
// =====================================

loadFlowers();

updateUserPanel();

if (localStorage.getItem("token")) {
    loadOrders();
}

// =====================================
// 14. ТАПСЫРЫС БЕРУ
// =====================================

async function orderFlower(flowerId) {

    const token = localStorage.getItem("token");

    if (!token) {
        alert("Тапсырыс беру үшін алдымен жүйеге кіріңіз!");
        return;
    }

    const quantity = Number(
        prompt("Қанша дана тапсырыс бересіз?", "1")
    );

    if (!Number.isInteger(quantity) || quantity <= 0) {
        alert("Дана санын дұрыс енгізіңіз!");
        return;
    }

    try {

        const response = await fetch("/api/orders", {
            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },

            body: JSON.stringify({
                flower_id: flowerId,
                quantity: quantity
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Тапсырыс беру қатесі");
        }

        alert("Тапсырысыңыз сәтті қабылданды!");

        loadOrders();

    } catch (error) {
        alert(error.message);
    }
}


// =====================================
// 15. МЕНІҢ ТАПСЫРЫСТАРЫМДЫ ЖҮКТЕУ
// =====================================

async function loadOrders() {

    const ordersList = document.getElementById("ordersList");

    const token = localStorage.getItem("token");

    if (!token) {
        ordersList.innerHTML =
            "<p>Тапсырыстарды көру үшін жүйеге кіріңіз.</p>";
        return;
    }

    try {

        const response = await fetch("/api/orders", {
            headers: {
                "Authorization": "Bearer " + token
            }
        });

        const orders = await response.json();

        if (!response.ok) {
            throw new Error(orders.message || "Тапсырыстарды жүктеу қатесі");
        }

        ordersList.innerHTML = "";

        if (orders.length === 0) {
            ordersList.innerHTML =
                "<p>Сізде әзірге тапсырыс жоқ.</p>";
            return;
        }

        orders.forEach(order => {

            const card = document.createElement("div");
            card.className = "order-card";

            const name = document.createElement("h3");
            name.textContent = order.flower_name;

            const quantity = document.createElement("p");
            quantity.textContent =
                "Саны: " + order.quantity + " дана";

            const price = document.createElement("p");
            price.textContent =
                "Жалпы бағасы: " +
                Number(order.total_price).toLocaleString("kk-KZ") +
                " ₸";

            const status = document.createElement("p");
            status.textContent =
                "Тапсырыс мәртебесі: " + order.status;

            const date = document.createElement("p");
            date.textContent =
                "Тапсырыс күні: " +
                new Date(order.created_at).toLocaleDateString("kk-KZ");

            card.append(name, quantity, price, status, date);

            ordersList.appendChild(card);

        });

    } catch (error) {

        ordersList.innerHTML =
            "<p>" + error.message + "</p>";

    }
}

