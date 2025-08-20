/* ================================
   API Helper
================================ */
const API = {
  base: "https://www.themealdb.com/api/json/v1/1/",
  categories: () => fetchJSON("list.php?c=list"),
  filterByCategory: (c) => fetchJSON(`filter.php?c=${encodeURIComponent(c)}`),
  searchMeals: (q) => fetchJSON(`search.php?s=${encodeURIComponent(q)}`),
  randomMeal: () => fetchJSON("random.php"),
  mealById: (id) => fetchJSON(`lookup.php?i=${encodeURIComponent(id)}`)
};

async function fetchJSON(path) {
  try {
    const res = await fetch(API.base + path, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(err);
    showStatus("Could not load data. Please try again.");
    throw err;
  }
}

/* ================================
   DOM Helpers
================================ */
const $ = (sel) => document.querySelector(sel);

function showStatus(msg = "", visible = true) {
  const el = $("#statusMsg");
  if (!el) return;
  el.hidden = !visible;
  el.textContent = visible ? msg : "";
}

/* ================================
   DOM Ready
================================ */
document.addEventListener("DOMContentLoaded", () => {
  if ($("#categories")) initRecipesPage();
  if ($("#meal-title")) initRecipePage();
});

/* ================================
   Recipes Page
================================ */
async function initRecipesPage() {
  wireSearch();
  await renderCategories();
}

function wireSearch() {
  const input = $("#searchInput");
  const searchBtn = $("#searchBtn");
  const randomBtn = $("#randomBtn");

  if (searchBtn && input) {
    searchBtn.addEventListener("click", () => runSearch(input.value.trim()));
    input.addEventListener("keydown", e => e.key === "Enter" && runSearch(input.value.trim()));
  }

  if (randomBtn) {
    randomBtn.addEventListener("click", async () => {
      showStatus("Picking something tasty for you…");
      try {
        const meal = (await API.randomMeal()).meals?.[0];
        if (meal) window.location.href = `recipe2.html?id=${meal.idMeal}`;
      } catch {}
    });
  }
}

async function runSearch(query) {
  if (!query) return showStatus("Type a meal name to search.");
  showStatus(`Searching "${query}"…`);
  try {
    const meals = (await API.searchMeals(query)).meals || [];
    renderSearchResults(meals, `Results for "${query}"`);
    showStatus(meals.length ? "" : `No meals found for "${query}".`, meals.length);
  } catch {}
}

function renderSearchResults(meals, heading) {
  const wrap = $("#categories");
  if (!wrap) return;
  wrap.innerHTML = `<h3 class="page-title" style="margin-top:1rem">${heading}</h3><div class="meals-grid"></div>`;
  const grid = wrap.querySelector(".meals-grid");

  meals.forEach(m => {
    const card = document.createElement("article");
    card.className = "meal-card";
    card.innerHTML = `
      <img class="meal-thumb" src="${m.strMealThumb}" alt="${m.strMeal}">
      <div class="meal-body">
        <div class="meal-title">${m.strMeal}</div>
        <a class="meal-link" href="recipe2.html?id=${m.idMeal}">View Recipe →</a>
      </div>`;
    grid.appendChild(card);
  });
}

async function renderCategories() {
  const grid = $("#categories");
  if (!grid) return;

  showStatus("Loading categories…");
  try {
    const cats = (await API.categories()).meals?.map(c => c.strCategory) || [];
    if (!cats.length) return showStatus("No categories found.");
    showStatus("", false);

    cats.forEach(cat => {
      const card = document.createElement("article");
      card.className = "category-card";

      const imgSrc = `https://www.themealdb.com/images/category/${encodeURIComponent(cat)}.png`;
      card.innerHTML = `
        <img class="category-cover" src="${imgSrc}" alt="${cat} category">
        <div class="category-body">
          <h3 class="category-title">${cat}</h3>
          <div class="category-actions">
            <button class="btn" data-cat="${cat}"><i class="fa-solid fa-bowl-food"></i> View Meals</button>
          </div>
          <div class="meals-grid" style="margin-top:1rem; display:none;"></div>
        </div>`;

      const btn = card.querySelector("button");
      const mealsGrid = card.querySelector(".meals-grid");

      btn.addEventListener("click", async () => {
        // Close other grids
        document.querySelectorAll(".category-card .meals-grid").forEach(g => {
          if (g !== mealsGrid) { g.style.display = "none"; g.innerHTML = ""; }
        });

        // Toggle this category
        if (mealsGrid.style.display === "block") {
          mealsGrid.style.display = "none";
          mealsGrid.innerHTML = "";
          return;
        }

        showStatus(`Loading ${cat} meals…`);
        try {
          const meals = (await API.filterByCategory(cat)).meals || [];
          mealsGrid.innerHTML = "";
          meals.forEach(m => {
            const mealBtn = document.createElement("button");
            mealBtn.className = "meal-name btn";
            mealBtn.textContent = m.strMeal;
            mealBtn.addEventListener("click", () => window.location.href = `recipe2.html?id=${m.idMeal}`);

            const mealItem = document.createElement("div");
            mealItem.className = "meal-item";
            mealItem.appendChild(mealBtn);
            mealsGrid.appendChild(mealItem);
          });
          mealsGrid.style.display = "block";
          showStatus("", false);
        } catch {
          showStatus(`Could not load meals for ${cat}.`);
        }
      });

      grid.appendChild(card);
    });
  } catch {}
}

/* ================================
   Recipe Page
================================ */
async function initRecipePage() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) return showStatus("No meal selected.");
  showStatus("Loading recipe details…");

  try {
    const meal = (await API.mealById(id)).meals?.[0];
    if (!meal) return showStatus("Recipe not found.");

    $("#meal-title").textContent = meal.strMeal;

    const img = $("#meal-img");
    img.src = meal.strMealThumb;
    img.alt = meal.strMeal;
    img.classList.remove("skeleton");

    const pills = $("#metaPills");
    ["strCategory","strArea"].forEach(f => {
      if (meal[f]) {
        const span = document.createElement("span");
        span.className = "pill";
        span.textContent = meal[f];
        pills.appendChild(span);
      }
    });

    meal.strTags?.split(",").forEach(t => {
      const span = document.createElement("span");
      span.className = "pill";
      span.textContent = `#${t.trim()}`;
      pills.appendChild(span);
    });

    const links = $("#linksRow");
    links.innerHTML = "";
    if(meal.strYoutube) links.appendChild(Object.assign(document.createElement("a"), { href:meal.strYoutube, target:"_blank", rel:"noopener", className:"btn outline", innerHTML:`<i class="fa-brands fa-youtube"></i> Watch` }));
    if(meal.strSource) links.appendChild(Object.assign(document.createElement("a"), { href:meal.strSource, target:"_blank", rel:"noopener", className:"btn outline", innerHTML:`<i class="fa-solid fa-up-right-from-square"></i> Source` }));

    const list = $("#ingredients");
    list.innerHTML = "";
    for(let i=1;i<=20;i++){
      const ing = meal[`strIngredient${i}`]?.trim();
      const measure = meal[`strMeasure${i}`]?.trim();
      if(ing) {
        const li = document.createElement("li");
        li.textContent = measure ? `${ing} — ${measure}` : ing;
        list.appendChild(li);
      }
    }

    $("#instructions").textContent = meal.strInstructions?.trim() || "";
    showStatus("", false);
  } catch {}
}

/* ================================
   Counter Animation
================================ */
const counters = document.querySelectorAll('.count');
const speed = 40;
let statsPlayed = false;
const statsSection = document.querySelector('.stats-section');

const animateCounters = () => counters.forEach(counter => {
  const update = () => {
    const target = +counter.dataset.target;
    const count = +counter.innerText;
    const inc = Math.ceil(target / speed);
    counter.innerText = count < target ? count + inc : target;
    if(count < target) setTimeout(update, 30);
  };
  update();
});

window.addEventListener('scroll', () => {
  if(statsSection && !statsPlayed && window.scrollY > statsSection.offsetTop - window.innerHeight + 100){
    animateCounters();
    statsPlayed = true;
  }
});
