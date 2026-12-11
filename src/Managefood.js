
import React, { useEffect, useState, useCallback } from "react";
import "./Managefood.css";

const API_URL = "http://localhost:5000/api/foods";
const RESTAURANT_API_URL = "http://localhost:5000/api/restaurants";
const SERVER_URL = "http://localhost:5000";

export default function ManageFood() {
  // FOOD LIST
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);

  // RESTAURANT LIST
  const [restaurants, setRestaurants] = useState([]);
  const [restaurantLoading, setRestaurantLoading] = useState(true);

  // FORM DATA
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Pizza");
  const [price, setPrice] = useState("");
  const [restaurantId, setRestaurantId] = useState("");
  const [image, setImage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // NORMALIZE API RESPONSE
  const getArray = (data, key) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(data?.data)) return data.data;
    return [];
  };

  // LOAD FOODS
  const loadFoods = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Failed to load foods");
      }

      const data = await response.json();
      setFoods(getArray(data, "foods"));
    } catch (error) {
      console.error("FOOD LOAD ERROR:", error);
      alert("Unable to load foods from database");
    } finally {
      setLoading(false);
    }
  }, []);

  // LOAD RESTAURANTS
  const loadRestaurants = useCallback(async () => {
    try {
      setRestaurantLoading(true);

      const response = await fetch(RESTAURANT_API_URL);

      if (!response.ok) {
        throw new Error("Failed to load restaurants");
      }

      const data = await response.json();
      setRestaurants(getArray(data, "restaurants"));
    } catch (error) {
      console.error("RESTAURANT LOAD ERROR:", error);
      alert("Unable to load restaurants from database");
    } finally {
      setRestaurantLoading(false);
    }
  }, []);

  // PAGE LOAD
  useEffect(() => {
    loadFoods();
    loadRestaurants();
  }, [loadFoods, loadRestaurants]);

  // ADD FOOD
  const addFood = async (e) => {
    e.preventDefault();

    if (
      !name.trim() ||
      price === "" ||
      Number(price) <= 0 ||
      !image
    ) {
      alert("Please enter Food Name, valid Price and select an Image");
      return;
    }

    if (!restaurantId) {
      alert("Please select a restaurant");
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("category", category);
      formData.append("price", price);
      formData.append("restaurantId", restaurantId);
      formData.append("image", image);

      const response = await fetch(API_URL, {
        method: "POST",
        body: formData,
      });

      const responseData = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          responseData.message || "Failed to add food"
        );
      }

      // Refresh list from database
      await loadFoods();

      // CLEAR FORM
      setName("");
      setCategory("Pizza");
      setPrice("");
      setRestaurantId("");
      setImage(null);

      e.target.reset();

      alert("Food Added Successfully! 🎉");
    } catch (error) {
      console.error("ADD FOOD ERROR:", error);
      alert(error.message || "Failed to add food");
    } finally {
      setSubmitting(false);
    }
  };

  // DELETE FOOD
  const deleteFood = async (id) => {
    if (!id) {
      alert("Food ID is missing");
      return;
    }

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this food?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const responseData = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          responseData.message || "Failed to delete food"
        );
      }

      setFoods((previousFoods) =>
        previousFoods.filter((food) => food._id !== id)
      );

      alert("Food Deleted Successfully!");
    } catch (error) {
      console.error("DELETE FOOD ERROR:", error);
      alert(error.message || "Failed to delete food");
    }
  };

  // IMAGE URL
  const getImageUrl = (imageValue) => {
    if (!imageValue) return "";

    if (typeof imageValue === "object") {
      imageValue =
        imageValue.url ||
        imageValue.path ||
        imageValue.filename ||
        "";
    }

    if (typeof imageValue !== "string" || !imageValue) {
      return "";
    }

    if (/^https?:\/\//i.test(imageValue)) {
      return imageValue;
    }

    const imagePath = imageValue.startsWith("/")
      ? imageValue
      : `/${imageValue}`;

    return `${SERVER_URL}${imagePath}`;
  };

  // GET RESTAURANT NAME
  const getRestaurantName = (food) => {
    const restaurantRef =
      food?.restaurantId ??
      food?.restaurant ??
      food?.restaurant_id;

    if (!restaurantRef) {
      return "Not Assigned";
    }

    // If restaurant is populated as an object
    if (typeof restaurantRef === "object") {
      const populatedName =
        restaurantRef.name || restaurantRef.restaurantName;

      if (populatedName) {
        return populatedName;
      }

      const populatedId =
        restaurantRef._id || restaurantRef.id;

      if (!populatedId) {
        return "Restaurant Not Found";
      }

      const matchedRestaurant = restaurants.find(
        (restaurant) =>
          String(restaurant._id) === String(populatedId)
      );

      return matchedRestaurant?.name || "Restaurant Not Found";
    }

    // If restaurant reference is an ID
    const matchedRestaurant = restaurants.find(
      (restaurant) =>
        String(restaurant._id) === String(restaurantRef)
    );

    return matchedRestaurant?.name || "Restaurant Not Found";
  };

  // JSX
  return (
    <div className="manage-food">
      {/* HEADER */}
      <div className="manage-header">
        <div>
          <h1>Manage Food</h1>
          <p>Add and manage food items by restaurant</p>
        </div>

        <a href="/Admindashboard">Back to Dashboard</a>
      </div>

      {/* ADD FOOD FORM */}
      <div className="food-form-box">
        <h2>Add New Food</h2>

        <form onSubmit={addFood}>
          {/* FOOD NAME */}
          <div className="food-form-field">
            <label>Food Name</label>
            <input
              type="text"
              placeholder="e.g. Margherita Pizza"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          {/* RESTAURANT */}
          <div className="food-form-field">
            <label>Restaurant</label>

            <select
              value={restaurantId}
              onChange={(e) => setRestaurantId(e.target.value)}
              disabled={restaurantLoading || submitting}
              required
            >
              <option value="">
                {restaurantLoading
                  ? "Loading Restaurants..."
                  : "Select Restaurant"}
              </option>

              {restaurants
                .filter(
                  (restaurant) =>
                    String(restaurant.status || "").toLowerCase() !==
                    "inactive"
                )
                .map((restaurant) => (
                  <option
                    key={restaurant._id}
                    value={restaurant._id}
                  >
                    {restaurant.name}
                  </option>
                ))}
            </select>

            {!restaurantLoading && restaurants.length === 0 && (
              <small>
                No restaurants found. Please add a restaurant first.
              </small>
            )}
          </div>

          {/* CATEGORY */}
          <div className="food-form-field">
            <label>Category</label>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              <option value="Pizza">Pizza</option>
              <option value="Burger">Burger</option>
              <option value="Pasta">Pasta</option>
              <option value="Sandwich">Sandwich</option>
              <option value="Dessert">Dessert</option>
              <option value="Drinks">Drinks</option>
            </select>
          </div>

          {/* PRICE */}
          <div className="food-form-field">
            <label>Price</label>

            <input
              type="number"
              min="1"
              placeholder="Price"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </div>

          {/* IMAGE */}
          <div className="food-form-field image-field">
            <label>Food Image</label>

            <input
              type="file"
              accept="image/*"
              onChange={(e) =>
                setImage(e.target.files?.[0] || null)
              }
              required
            />
          </div>

          {/* ADD BUTTON */}
          <button
            type="submit"
            className="add-food-btn"
            disabled={submitting || restaurantLoading}
          >
            {submitting ? "Adding Food..." : "Add Food"}
          </button>
        </form>
      </div>

      {/* FOOD LIST */}
      <div className="food-list-box">
        <div className="food-list-header">
          <div>
            <h2>Food List</h2>
            <p>Food items assigned to restaurants</p>
          </div>

          <span className="food-count">
            {foods.length} Foods
          </span>
        </div>

        {loading ? (
          <div className="food-loading">
            Loading foods...
          </div>
        ) : foods.length === 0 ? (
          <div className="no-foods">
            No food items available.
          </div>
        ) : (
          <div className="food-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Food Name</th>
                  <th>Restaurant</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {foods.map((food) => (
                  <tr key={food._id}>
                    {/* IMAGE */}
                    <td>
                      {getImageUrl(food.image) ? (
                        <img
                          src={getImageUrl(food.image)}
                          alt={food.name || "Food"}
                          className="food-image"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="no-food-image">
                          🍽️
                        </div>
                      )}
                    </td>

                    {/* FOOD NAME */}
                    <td>
                      <strong>
                        {food.name || "Unnamed Food"}
                      </strong>
                    </td>

                    {/* RESTAURANT */}
                    <td>
                      <span className="restaurant-name">
                        {getRestaurantName(food)}
                      </span>
                    </td>

                    {/* CATEGORY */}
                    <td>
                      <span className="category-badge">
                        {food.category || "Uncategorized"}
                      </span>
                    </td>

                    {/* PRICE */}
                    <td>
                      <strong className="food-price">
                        ₹{food.price ?? 0}
                      </strong>
                    </td>

                    {/* DELETE */}
                    <td>
                      <button
                        type="button"
                        className="delete-btn"
                        onClick={() => deleteFood(food._id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
