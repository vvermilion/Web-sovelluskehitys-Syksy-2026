const baseURL = "https://media2.edu.metropolia.fi/restaurant";

const restaurantList = [];

// haetaan kaikki ravintolat apista
async function getRestaurants() {
  try {
    const response = await fetch(`${baseURL}/api/v1/restaurants`);
    if (!response.ok) {
      throw new Error(`Error: ${response.status}`);
    }
    const data = await response.json();
    restaurantList.push(...data);
    initializeRestaurants();
  } catch (error) {
    console.error("Failed to fetch.", error.message);
  }
}

async function getDailyMenu(id) {
  try {
    const response = await fetch(
      `${baseURL}/api/v1/restaurants/daily/${id}/fi`
    );
    if (!response.ok) {
      throw new Error(`Èrror: ${response.status}`);
    }
    const menuData = await response.json();
    return menuData;
  } catch (error) {
    console.error("Failed to fetch.", error.message);
    return null;
  }
}

async function getWeeklyMenu(id) {
  try {
    const response = await fetch(
      `${baseURL}/api/v1/restaurants/weekly/${id}/fi`
    );
    if (!response.ok) {
      throw new Error(`Error: ${response.status}`);
    }
    const weeklyMenuData = await response.json();
    return weeklyMenuData;
  } catch (error) {
    console.error("Failed to fetch.", error.message);
    return null;
  }
}
// näillä täytetään ravintolan tietoikkuna
const modalWindow = document.querySelector("#restaurant-modal");
const modalName = document.querySelector("#name");
const modalAddress = document.querySelector("#address");
const modalPostalCode = document.querySelector("#postalcode");
const modalCity = document.querySelector("#city");
const modalPhonenum = document.querySelector("#phonenum");
const modalCompany = document.querySelector("#company");
const modalDailyMenu = document.querySelector("#dailymenu");
const modalButton = document.querySelector("#closebtn");
const dailyMenuButton = document.querySelector("#daily-menu-btn");
const weeklyMenuButton = document.querySelector("#weekly-menu-btn");

let selectedRestaurant = null;
const searchInput = document.querySelector("#restaurant-search");
const cityFilter = document.querySelector("#city-filter");
const companyFilter = document.querySelector("#company-filter");
const locationStatus = document.querySelector("#location-status");
const accountStatus = document.querySelector("#account-status");
let userLocation = null;
let favoriteRestaurantId = null;
const currentUserKey = "restaurantAppUsername";
const tokenStorageKey = "restaurantAppToken";

function getCurrentUser() {
  return localStorage.getItem(currentUserKey);
}

function getFavoriteStorageKey(username = getCurrentUser()) {
  return `restaurantFavorite:${username}`;
}

function loadFavorite() {
  const username = getCurrentUser();
  if (!username) return null;

  try {
    return localStorage.getItem(getFavoriteStorageKey(username));
  } catch (error) {
    console.error("Could not load saved favorite.", error);
    return null;
  }
}

function saveFavorite(restaurantId) {
  const username = getCurrentUser();
  if (!username) return;

  try {
    // pidetään valinta muistissa myös sivun vaihdon jälkeen
    if (restaurantId) {
      localStorage.setItem(getFavoriteStorageKey(username), restaurantId);
    } else {
      localStorage.removeItem(getFavoriteStorageKey(username));
    }
  } catch (error) {
    console.error("Could not save favorite locally.", error);
    accountStatus.textContent =
      "Suosikki tallentui palvelimelle, mutta sen paikallinen tallennus epäonnistui.";
  }
}

function updateAccountMenu() {
  const loggedIn = Boolean(getCurrentUser() && localStorage.getItem(tokenStorageKey));
  document.querySelector("#guest-menu").hidden = loggedIn;
  document.querySelector("#user-menu").hidden = !loggedIn;
  signinButton.textContent = loggedIn ? getCurrentUser() : "Kirjaudu sisään";
}

// tällä saa tietoikkunan kiinni
modalButton.addEventListener("click", () => {
  modalWindow.close();
});

modalWindow.addEventListener("cancel", (event) => {
  event.preventDefault();
});

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderCourses(courses) {
  if (!courses || courses.length === 0) {
    return "<p>Menua ei ole saatavilla.</p>";
  }

  const menuHtml = courses.map((course) => {
    const name = escapeHtml(course.name);
    const price = escapeHtml(course.price);
    const diets = escapeHtml(course.diets);
    return `<li><strong>${name}</strong>${price ? `: ${price}` : ""}${diets ? ` (${diets})` : ""}</li>`;
  }).join("");

  return `<ul>${menuHtml}</ul>`;
}

function setActiveMenu(button) {
  [dailyMenuButton, weeklyMenuButton].forEach((menuButton) => {
    const isActive = menuButton === button;
    menuButton.classList.toggle("active", isActive);
    menuButton.setAttribute("aria-selected", String(isActive));
  });
}

async function showDailyMenu() {
  if (!selectedRestaurant) return;
  setActiveMenu(dailyMenuButton);
  modalDailyMenu.innerHTML = "<p>Ladataan päivän menu...</p>";
  const menu = await getDailyMenu(selectedRestaurant._id);
  modalDailyMenu.innerHTML = menu
    ? renderCourses(menu.courses)
    : "<p>Menua ei ole saatavilla.</p>";
}

async function showWeeklyMenu() {
  if (!selectedRestaurant) return;
  setActiveMenu(weeklyMenuButton);
  modalDailyMenu.innerHTML = "<p>Ladataan viikon menu...</p>";
  const menu = await getWeeklyMenu(selectedRestaurant._id);

  if (!menu) {
    modalDailyMenu.innerHTML = "<p>Menua ei ole saatavilla.</p>";
    return;
  }

  const days = Array.isArray(menu)
    ? menu
    : Array.isArray(menu.days)
      ? menu.days
      : menu.courses
        ? [{ courses: menu.courses }]
        : Object.entries(menu).map(([date, courses]) => ({
            date,
            courses: Array.isArray(courses) ? courses : courses?.courses,
          }));

  if (days.length === 0) {
    modalDailyMenu.innerHTML = "<p>Menua ei ole saatavilla.</p>";
    return;
  }

  modalDailyMenu.innerHTML = days.map((day) => {
    const date = escapeHtml(day.date || day.day || "");
    return `${date ? `<h4>${date}</h4>` : ""}${renderCourses(day.courses)}`;
  }).join("");
}

dailyMenuButton.addEventListener("click", showDailyMenu);
weeklyMenuButton.addEventListener("click", showWeeklyMenu);

// tehdään ravintoloista taulukon rivit
function createTable(restaurants = restaurantList) {
  const tableBody = document.querySelector("#restaurant-list");
  tableBody.innerHTML = "";

  if (restaurants.length === 0) {
    const emptyRow = document.createElement("tr");
    const emptyCell = document.createElement("td");
    emptyCell.colSpan = 3;
    emptyCell.className = "no-results";
    emptyCell.textContent = "Ravintoloita ei löytynyt.";
    emptyRow.appendChild(emptyCell);
    tableBody.appendChild(emptyRow);
    return;
  }

  // käydään ravintolat läpi ja rakennetaan niille omat rivit
  restaurants.forEach((restaurant) => {
    let newRow = document.createElement("tr");
    let nameCell = document.createElement("td");
    nameCell.textContent = `${restaurant.name}`;
    let addressCell = document.createElement("td");
    addressCell.textContent = `${restaurant.address}`;
    let favoriteCell = document.createElement("td");
    let favoriteButton = document.createElement("button");
    favoriteButton.type = "button";
    favoriteButton.className = "fav-btn";
    const isFavorite = favoriteRestaurantId === restaurant._id;
    const loggedIn = Boolean(
      getCurrentUser() && localStorage.getItem(tokenStorageKey)
    );
    favoriteButton.disabled = !loggedIn;
    favoriteButton.title = !loggedIn
      ? "Kirjaudu sisään käyttääksesi suosikkeja"
      : isFavorite
        ? "Poista lempiravintoloista"
        : "Valitse suosikkiravintolaksi";
    favoriteButton.textContent = isFavorite ? "★" : "☆";
    favoriteButton.classList.toggle("favorited", isFavorite);
    favoriteButton.setAttribute("aria-pressed", String(isFavorite));
    favoriteButton.setAttribute(
      "aria-label",
      isFavorite ? "Poista lempiravintoloista" : "Valitse lempiravintolaksi"
    );
    if (isFavorite) {
      const favoriteLabel = document.createElement("span");
      favoriteLabel.className = "favorite-label";
      favoriteLabel.textContent = "Lempiravintolasi";
      nameCell.appendChild(favoriteLabel);
      newRow.classList.add("favorite-restaurant");
    }
    favoriteButton.addEventListener("click", async (event) => {
      event.stopPropagation();
      const token = localStorage.getItem(tokenStorageKey);
      if (!getCurrentUser() || !token) return;
      const newFavoriteId = isFavorite ? null : restaurant._id;
      // samaa tähteä painamalla valinta poistuu, muuten vaihdetaan ravintola
      const update = newFavoriteId
        ? { favouriteRestaurant: newFavoriteId }
        : {};

      document.querySelectorAll(".fav-btn").forEach((button) => {
        button.disabled = true;
      });
      accountStatus.textContent = newFavoriteId
        ? "Tallennetaan suosikkia..."
        : "Poistetaan lempiravintolaa...";
      try {
        const response = await fetch(
          "https://media2.edu.metropolia.fi/restaurant/api/v1/users",
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(update),
          }
        );

        if (!response.ok) {
          const errorBody = await response.text();
          let message = `Virhe: ${response.status}`;
          try {
            const errorData = JSON.parse(errorBody);
            message = errorData.message || errorData.error || message;
          } catch {
            if (errorBody) message = errorBody;
          }
          throw new Error(message);
        }

        favoriteRestaurantId = newFavoriteId;
        saveFavorite(newFavoriteId);
        if (!accountStatus.textContent.startsWith("Suosikki tallentui")) {
          accountStatus.textContent = newFavoriteId
            ? `${restaurant.name} on nyt lempiravintolasi.`
            : "Lempiravintola poistettiin.";
        }
        filterRestaurants();
      } catch (error) {
        accountStatus.textContent =
          error.message || "Suosikkiravintolan tallennus epäonnistui.";
        filterRestaurants();
      }
    });
    favoriteCell.appendChild(favoriteButton);
    newRow.appendChild(nameCell);
    newRow.appendChild(addressCell);
    newRow.appendChild(favoriteCell);
    newRow.className = "restaurant-row";
    newRow.tabIndex = 0;
    newRow.setAttribute("role", "button");
    tableBody.appendChild(newRow);

    const openRestaurant = async () => {
      const allRows = document.querySelectorAll("tr");
      allRows.forEach((row) => {
        row.classList.remove("highlight");
      });
      newRow.classList.add("highlight");

      //add info to modal
      selectedRestaurant = restaurant;
      modalName.textContent = `${restaurant.name}`;
      modalAddress.textContent = `Osoite: ${restaurant.address}`;
      modalCity.textContent = `Kaupunki: ${restaurant.city}`;
      modalCompany.textContent = `Yritys: ${restaurant.company}`;
      modalPhonenum.textContent = `Puhelinnumero: ${restaurant.phone}`;
      modalPostalCode.textContent = `Postinumero: ${restaurant.postalCode}`;
      modalWindow.showModal();
      await showDailyMenu();
    };

    newRow.addEventListener("click", openRestaurant);
    newRow.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openRestaurant();
      }
    });

  });
}
// täytetään valikot niillä kaupungeilla ja firmoilla, joita oikeesti löytyy
function populateFilters() {
  const cities = [...new Set(
    restaurantList
      .map((restaurant) => restaurant.city)
      .filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, "fi"));

  const companies = [...new Set(
    restaurantList
      .map((restaurant) => restaurant.company)
      .filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, "fi"));

  cityFilter.innerHTML = '<option value="">Kaikki kaupungit</option>';
  cities.forEach((city) => {
    const option = document.createElement("option");
    option.value = city;
    option.textContent = city;
    cityFilter.appendChild(option);
  });

  companyFilter.innerHTML = '<option value="">Kaikki yritykset</option>';
  companies.forEach((company) => {
    const option = document.createElement("option");
    option.value = company;
    option.textContent = company;
    companyFilter.appendChild(option);
  });
}

function filterRestaurants() {
  const searchTerm = searchInput.value.trim().toLocaleLowerCase("fi");
  const selectedCity = cityFilter.value;
  const selectedCompany = companyFilter.value;

  const filteredRestaurants = restaurantList.filter((restaurant) => {
    const restaurantName = (restaurant.name || "").toLocaleLowerCase("fi");
    const matchesSearch = !searchTerm || restaurantName.includes(searchTerm);
    const matchesCity = !selectedCity || restaurant.city === selectedCity;
    const matchesCompany = !selectedCompany || restaurant.company === selectedCompany;
    return matchesSearch && matchesCity && matchesCompany;
  });
  // lempiravintola tulee ekana, muut läheisyysjärjestykseen
  filteredRestaurants.sort((a, b) => {
    const aIsFavorite = a._id === favoriteRestaurantId;
    const bIsFavorite = b._id === favoriteRestaurantId;
    if (aIsFavorite !== bIsFavorite) return aIsFavorite ? -1 : 1;

    if (userLocation) {
      const distanceDifference =
        calculateDistance(userLocation, a) -
        calculateDistance(userLocation, b);
      if (!Number.isNaN(distanceDifference) && distanceDifference !== 0) {
        return distanceDifference;
      }
    }
    return a.name.localeCompare(b.name, "fi");
  });

  createTable(filteredRestaurants);
}

function calculateDistance(userCoordinates, restaurant) {
  const coordinates = restaurant.location?.coordinates;
  if (!coordinates || coordinates.length < 2) return Infinity;

  const longitude = coordinates[0];
  const latitude = coordinates[1];
  const earthRadiusKm = 6371;
  const toRadians = (degrees) => degrees * (Math.PI / 180);
  const latitudeDifference = toRadians(latitude - userCoordinates.latitude);
  const longitudeDifference = toRadians(longitude - userCoordinates.longitude);

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(userCoordinates.latitude)) *
      Math.cos(toRadians(latitude)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function requestUserLocation() {
  if (!navigator.geolocation) {
    locationStatus.textContent = "Sijaintia ei tueta tässä selaimessa.";
    return;
  }
  // kysytään lupa sijaintiin, jotta lähimmät ravintolat löytyy
  navigator.geolocation.getCurrentPosition(
    (position) => {
      userLocation = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      };
      filterRestaurants();
    },
    () => {
      locationStatus.textContent = "Sijaintia ei voitu hakea. Käytetään aakkosjärjestystä.";
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
  );
}

searchInput.addEventListener("input", filterRestaurants);
cityFilter.addEventListener("change", filterRestaurants);
companyFilter.addEventListener("change", filterRestaurants);

const signinButton = document.querySelector(".signin-btn");
const signinDropdown = document.querySelector(".signin-dropdown");
const createUserButton = document.querySelector("#create-user-btn");
const loginButton = document.querySelector("#login-btn");
const logoutButton = document.querySelector("#logout-btn");

favoriteRestaurantId = loadFavorite();
updateAccountMenu();

signinButton.addEventListener("click", (event) => {
  event.stopPropagation();
  const isOpen = !signinDropdown.hidden;
  signinDropdown.hidden = isOpen;
  signinButton.setAttribute("aria-expanded", String(!isOpen));
});

createUserButton.addEventListener("click", () => {
  window.location.href = "create-user.html";
});

loginButton.addEventListener("click", () => {
  window.location.href = "login.html";
});

logoutButton.addEventListener("click", () => {
  localStorage.removeItem(currentUserKey);
  localStorage.removeItem(tokenStorageKey);
  favoriteRestaurantId = null;
  accountStatus.textContent = "Olet kirjautunut ulos.";
  updateAccountMenu();
  filterRestaurants();
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".account-menu")) {
    signinDropdown.hidden = true;
    signinButton.setAttribute("aria-expanded", "false");
  }
});

function initializeRestaurants() {
  console.log(`Number of restaurants loaded: `, restaurantList.length);
  restaurantList.sort((a, b) => a.name.localeCompare(b.name));
  favoriteRestaurantId = loadFavorite();
  updateAccountMenu();
  populateFilters();
  filterRestaurants();
  requestUserLocation();
}
getRestaurants();
