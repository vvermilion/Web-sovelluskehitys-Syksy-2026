const baseURL = "https://media2.edu.metropolia.fi/restaurant";

const restaurantList = [];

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
// modal window components
const modalWindow = document.querySelector("#restaurant-modal");
const modalName = document.querySelector("#name");
const modalAddress = document.querySelector("#address");
const modalPostalCode = document.querySelector("#postalcode");
const modalCity = document.querySelector("#city");
const modalPhonenum = document.querySelector("#phonenum");
const modalCompany = document.querySelector("#company");
const modalDailyMenu = document.querySelector("#dailymenu");
const modalButton = document.querySelector("#closebtn");

//close button
modalButton.addEventListener("click", () => {
  modalWindow.close();
});

// get the table
function createTable() {
  const tableBody = document.querySelector("#restaurant-list");
  tableBody.innerHTML = "";
  // looping for every restaurant, making a row and two cells and attaching them
  restaurantList.forEach((restaurant) => {
    let newRow = document.createElement("tr");
    let nameCell = document.createElement("td");
    nameCell.textContent = `${restaurant.name}`;
    let addressCell = document.createElement("td");
    addressCell.textContent = `${restaurant.address}`;
    let favoriteCell = document.createElement("td");
    let favoriteButton = document.createElement("button");
    favoriteButton.type = "button";
    favoriteButton.className = "fav-btn";
    favoriteButton.title = "Merkitse suosikiksi";
    favoriteButton.textContent = "☆";
    favoriteButton.addEventListener("click", (event) => {
      event.stopPropagation();
      favoriteButton.classList.toggle("favorited");
      const isFavorite = favoriteButton.classList.contains("favorited");
      favoriteButton.textContent = isFavorite ? "★" : "☆";
      favoriteButton.setAttribute("aria-pressed", String(isFavorite));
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
      modalName.textContent = `Nimi: ${restaurant.name}`;
      modalAddress.textContent = `Osoite: ${restaurant.address}`;
      modalCity.textContent = `Kaupunki: ${restaurant.city}`;
      modalCompany.textContent = `Yritys: ${restaurant.company}`;
      modalPhonenum.textContent = `Puhelinnumero: ${restaurant.phone}`;
      modalPostalCode.textContent = `Postinumero: ${restaurant.postalCode}`;
      modalWindow.showModal();

      const menu = await getDailyMenu(restaurant._id);
      if (menu && menu.courses && menu.courses.length > 0) {
        let menuHtml = "";
        menu.courses.forEach((course) => {
          menuHtml += `<li><strong>${course.name}</strong>${course.price ? `: ${course.price}` : ""}${course.diets ? ` (${course.diets})` : ""}</li>`;
        });
        modalDailyMenu.innerHTML = `<ul>${menuHtml}</ul>`;
      } else {
        modalDailyMenu.innerHTML = "<p>Ei menua tälle päivälle.</p>";
      }
    };

    newRow.addEventListener("click", openRestaurant);
    
  });
}

function initializeRestaurants() {
  console.log(`Number of restaurants loaded: `, restaurantList.length);
  restaurantList.sort((a, b) => a.name.localeCompare(b.name));
  createTable();
}
getRestaurants();
